import { ComplianceSnapshot, PoolMemberInput, PoolMemberResult } from "../domain/compliance.js";
import { RouteRepository, ComplianceRepository, BankRepository, PoolRepository } from "../ports/repositories.js";
import { DEFAULT_TARGET_INTENSITY, ENERGY_PER_TON_FUEL_MJ } from "./constants.js";
import { DomainError } from "../../shared/errors.js";

export class ComplianceService {
  constructor(
    private readonly routeRepo: RouteRepository,
    private readonly complianceRepo: ComplianceRepository,
    private readonly bankRepo: BankRepository,
    private readonly poolRepo: PoolRepository
  ) {}

  async computeCb(shipId: string, year: number, targetIntensity = DEFAULT_TARGET_INTENSITY): Promise<ComplianceSnapshot> {
    const routes = await this.routeRepo.list({ year });
    const route = routes.find((r) => r.shipId === shipId);

    if (!route) {
      throw new DomainError("Route for ship and year not found");
    }

    const energyInScope = route.fuelConsumption * ENERGY_PER_TON_FUEL_MJ;
    const cbGco2eq = (targetIntensity - route.ghgIntensity) * energyInScope;
    const snapshot = { shipId, year, cbGco2eq: Number(cbGco2eq.toFixed(2)) };
    await this.complianceRepo.saveSnapshot(snapshot);
    return snapshot;
  }

  async adjustedCb(shipId: string, year: number): Promise<ComplianceSnapshot> {
    const snapshot = await this.complianceRepo.getSnapshot(shipId, year);
    if (!snapshot) {
      throw new DomainError("Compliance snapshot not found. Compute CB first.");
    }

    const banked = await this.bankRepo.total(shipId, year);
    return { ...snapshot, cbGco2eq: Number((snapshot.cbGco2eq + banked).toFixed(2)) };
  }

  async bankSurplus(shipId: string, year: number, amount?: number): Promise<{ banked: number; cbBefore: number; cbAfter: number }> {
    const snapshot = await this.complianceRepo.getSnapshot(shipId, year);
    if (!snapshot) {
      throw new DomainError("Compliance snapshot not found. Compute CB first.");
    }
    if (snapshot.cbGco2eq <= 0) {
      throw new DomainError("Cannot bank non-positive CB");
    }

    const banked = amount ?? snapshot.cbGco2eq;
    if (banked <= 0 || banked > snapshot.cbGco2eq) {
      throw new DomainError("Invalid banking amount");
    }

    await this.bankRepo.create(shipId, year, banked);
    const cbAfter = snapshot.cbGco2eq - banked;
    await this.complianceRepo.saveSnapshot({ ...snapshot, cbGco2eq: cbAfter });
    return { banked, cbBefore: snapshot.cbGco2eq, cbAfter: Number(cbAfter.toFixed(2)) };
  }

  async applyBanked(shipId: string, year: number, amount: number): Promise<{ applied: number; cbBefore: number; cbAfter: number }> {
    const snapshot = await this.complianceRepo.getSnapshot(shipId, year);
    if (!snapshot) {
      throw new DomainError("Compliance snapshot not found. Compute CB first.");
    }
    if (snapshot.cbGco2eq >= 0) {
      throw new DomainError("Banking apply is only needed for deficit CB");
    }

    const available = await this.bankRepo.total(shipId, year);
    if (amount <= 0 || amount > available) {
      throw new DomainError("Requested amount exceeds banked balance");
    }

    await this.bankRepo.consume(shipId, year, amount);
    const cbAfter = snapshot.cbGco2eq + amount;
    await this.complianceRepo.saveSnapshot({ ...snapshot, cbGco2eq: cbAfter });
    return { applied: amount, cbBefore: snapshot.cbGco2eq, cbAfter: Number(cbAfter.toFixed(2)) };
  }

  async bankRecords(shipId: string, year: number) {
    return this.bankRepo.list(shipId, year);
  }

  async createPool(year: number, members: PoolMemberInput[]): Promise<{ poolId: number; members: PoolMemberResult[]; sum: number }> {
    if (members.length < 2) {
      throw new DomainError("Pool requires at least 2 ships");
    }

    const sum = members.reduce((acc, curr) => acc + curr.cb, 0);
    if (sum < 0) {
      throw new DomainError("Pool invalid: sum(adjustedCB) must be >= 0");
    }

    const sorted = [...members].sort((a, b) => b.cb - a.cb);
    const results = sorted.map((m) => ({ shipId: m.shipId, cbBefore: m.cb, cbAfter: m.cb }));

    let i = 0;
    let j = results.length - 1;
    while (i < j) {
      while (i < results.length && results[i].cbAfter <= 0) i += 1;
      while (j >= 0 && results[j].cbAfter >= 0) j -= 1;
      if (i >= j) break;

      const donor = results[i];
      const receiver = results[j];
      const transfer = Math.min(donor.cbAfter, -receiver.cbAfter);
      donor.cbAfter -= transfer;
      receiver.cbAfter += transfer;
    }

    for (const member of results) {
      if (member.cbBefore < 0 && member.cbAfter < member.cbBefore) {
        throw new DomainError(`Deficit ship ${member.shipId} exits worse`);
      }
      if (member.cbBefore > 0 && member.cbAfter < 0) {
        throw new DomainError(`Surplus ship ${member.shipId} exits negative`);
      }
    }

    const poolId = await this.poolRepo.createPool(year, results);
    return { poolId, members: results, sum: Number(sum.toFixed(2)) };
  }
}
