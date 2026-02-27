import { describe, expect, it } from "vitest";
import { ComplianceService } from "../../src/core/application/compliance-usecases.js";
import { RouteService } from "../../src/core/application/route-usecases.js";
import { BankRepository, ComplianceRepository, PoolRepository, RouteRepository } from "../../src/core/ports/repositories.js";
import { Route } from "../../src/core/domain/route.js";
import { BankEntry, ComplianceSnapshot, PoolMemberResult } from "../../src/core/domain/compliance.js";

const routes: Route[] = [
  { id: 1, routeId: "R001", shipId: "S001", vesselType: "Container", fuelType: "HFO", year: 2024, ghgIntensity: 91, fuelConsumption: 5000, distance: 12000, totalEmissions: 4500, isBaseline: true },
  { id: 2, routeId: "R002", shipId: "S002", vesselType: "BulkCarrier", fuelType: "LNG", year: 2024, ghgIntensity: 88, fuelConsumption: 4800, distance: 11500, totalEmissions: 4200, isBaseline: false },
  { id: 3, routeId: "R003", shipId: "S003", vesselType: "Tanker", fuelType: "MGO", year: 2024, ghgIntensity: 93.5, fuelConsumption: 5100, distance: 12500, totalEmissions: 4700, isBaseline: false }
];

class FakeRouteRepo implements RouteRepository {
  constructor(private readonly data: Route[]) {}
  async list(filters?: { vesselType?: string; fuelType?: string; year?: number }): Promise<Route[]> {
    return this.data.filter((r) => (!filters?.year || r.year === filters.year));
  }
  async setBaseline(routeId: string): Promise<void> {
    this.data.forEach((r) => {
      r.isBaseline = r.routeId === routeId;
    });
  }
}

class FakeComplianceRepo implements ComplianceRepository {
  private readonly map = new Map<string, ComplianceSnapshot>();
  key(shipId: string, year: number) {
    return `${shipId}-${year}`;
  }
  async saveSnapshot(snapshot: ComplianceSnapshot): Promise<void> {
    this.map.set(this.key(snapshot.shipId, snapshot.year), snapshot);
  }
  async getSnapshot(shipId: string, year: number): Promise<ComplianceSnapshot | null> {
    return this.map.get(this.key(shipId, year)) ?? null;
  }
}

class FakeBankRepo implements BankRepository {
  private readonly entries: BankEntry[] = [];
  async list(shipId: string, year: number): Promise<BankEntry[]> {
    return this.entries.filter((e) => e.shipId === shipId && e.year === year);
  }
  async total(shipId: string, year: number): Promise<number> {
    return this.entries.filter((e) => e.shipId === shipId && e.year === year).reduce((acc, curr) => acc + curr.amountGco2eq, 0);
  }
  async create(shipId: string, year: number, amountGco2eq: number): Promise<void> {
    this.entries.push({ id: this.entries.length + 1, shipId, year, amountGco2eq });
  }
  async consume(shipId: string, year: number, amountGco2eq: number): Promise<void> {
    this.entries.push({ id: this.entries.length + 1, shipId, year, amountGco2eq: -amountGco2eq });
  }
}

class FakePoolRepo implements PoolRepository {
  async createPool(_year: number, _members: PoolMemberResult[]): Promise<number> {
    return 101;
  }
}

describe("RouteService", () => {
  it("computes comparison with percent diff", async () => {
    const svc = new RouteService(new FakeRouteRepo(routes));
    const data = await svc.comparison(89.3368);
    const baseline = data.find((r) => r.isBaseline);
    expect(baseline?.percentDiff).toBe(0);
    const r2 = data.find((r) => r.routeId === "R002");
    expect(r2?.percentDiff).toBeCloseTo(-3.3, 1);
  });
});

describe("ComplianceService", () => {
  it("computes CB formula and saves snapshot", async () => {
    const svc = new ComplianceService(new FakeRouteRepo(routes), new FakeComplianceRepo(), new FakeBankRepo(), new FakePoolRepo());
    const result = await svc.computeCb("S002", 2024);
    expect(result.cbGco2eq).toBeGreaterThan(0);
  });

  it("banks and applies entries", async () => {
    const routeRepo = new FakeRouteRepo(routes);
    const complianceRepo = new FakeComplianceRepo();
    const bankRepo = new FakeBankRepo();
    const svc = new ComplianceService(routeRepo, complianceRepo, bankRepo, new FakePoolRepo());

    await complianceRepo.saveSnapshot({ shipId: "S001", year: 2024, cbGco2eq: 1000 });
    const banked = await svc.bankSurplus("S001", 2024, 600);
    expect(banked.cbAfter).toBe(400);

    await complianceRepo.saveSnapshot({ shipId: "S001", year: 2024, cbGco2eq: -500 });
    const applied = await svc.applyBanked("S001", 2024, 300);
    expect(applied.cbAfter).toBe(-200);
  });

  it("creates pool with valid allocation", async () => {
    const svc = new ComplianceService(new FakeRouteRepo(routes), new FakeComplianceRepo(), new FakeBankRepo(), new FakePoolRepo());
    const pool = await svc.createPool(2025, [
      { shipId: "S002", cb: 1000 },
      { shipId: "S003", cb: -300 },
      { shipId: "S004", cb: -200 }
    ]);
    expect(pool.poolId).toBe(101);
    expect(pool.sum).toBe(500);
    expect(pool.members.find((m) => m.shipId === "S003")?.cbAfter).toBe(0);
  });
});
