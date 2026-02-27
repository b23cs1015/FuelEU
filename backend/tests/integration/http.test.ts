import request from "supertest";
import { describe, expect, it } from "vitest";
import { buildApp } from "../../src/adapters/inbound/http/app.js";
import { RouteService } from "../../src/core/application/route-usecases.js";
import { ComplianceService } from "../../src/core/application/compliance-usecases.js";
import { RouteRepository, ComplianceRepository, BankRepository, PoolRepository } from "../../src/core/ports/repositories.js";
import { Route } from "../../src/core/domain/route.js";
import { ComplianceSnapshot, BankEntry, PoolMemberResult } from "../../src/core/domain/compliance.js";

class InMemoryRouteRepo implements RouteRepository {
  routes: Route[] = [
    { id: 1, routeId: "R001", shipId: "S001", vesselType: "Container", fuelType: "HFO", year: 2024, ghgIntensity: 91, fuelConsumption: 5000, distance: 12000, totalEmissions: 4500, isBaseline: true },
    { id: 2, routeId: "R002", shipId: "S002", vesselType: "BulkCarrier", fuelType: "LNG", year: 2024, ghgIntensity: 88, fuelConsumption: 4800, distance: 11500, totalEmissions: 4200, isBaseline: false }
  ];
  async list(filters?: { vesselType?: string; fuelType?: string; year?: number }): Promise<Route[]> {
    return this.routes.filter((r) => (!filters?.year || r.year === filters.year));
  }
  async setBaseline(routeId: string): Promise<void> {
    this.routes = this.routes.map((r) => ({ ...r, isBaseline: r.routeId === routeId }));
  }
}

class InMemoryComplianceRepo implements ComplianceRepository {
  item: ComplianceSnapshot | null = null;
  async saveSnapshot(snapshot: ComplianceSnapshot): Promise<void> {
    this.item = snapshot;
  }
  async getSnapshot(shipId: string, year: number): Promise<ComplianceSnapshot | null> {
    if (!this.item) return null;
    if (this.item.shipId !== shipId || this.item.year !== year) return null;
    return this.item;
  }
}

class InMemoryBankRepo implements BankRepository {
  entries: BankEntry[] = [];
  async list(shipId: string, year: number): Promise<BankEntry[]> {
    return this.entries.filter((e) => e.shipId === shipId && e.year === year);
  }
  async total(shipId: string, year: number): Promise<number> {
    return this.entries.filter((e) => e.shipId === shipId && e.year === year).reduce((acc, e) => acc + e.amountGco2eq, 0);
  }
  async create(shipId: string, year: number, amountGco2eq: number): Promise<void> {
    this.entries.push({ id: this.entries.length + 1, shipId, year, amountGco2eq });
  }
  async consume(shipId: string, year: number, amountGco2eq: number): Promise<void> {
    this.entries.push({ id: this.entries.length + 1, shipId, year, amountGco2eq: -amountGco2eq });
  }
}

class InMemoryPoolRepo implements PoolRepository {
  async createPool(_year: number, _members: PoolMemberResult[]): Promise<number> {
    return 1;
  }
}

describe("HTTP", () => {
  it("returns routes and comparison", async () => {
    const routeRepo = new InMemoryRouteRepo();
    const routeService = new RouteService(routeRepo);
    const complianceService = new ComplianceService(routeRepo, new InMemoryComplianceRepo(), new InMemoryBankRepo(), new InMemoryPoolRepo());
    const app = buildApp({ routeService, complianceService });

    const routesRes = await request(app).get("/routes");
    expect(routesRes.status).toBe(200);
    expect(routesRes.body).toHaveLength(2);

    const cmpRes = await request(app).get("/routes/comparison");
    expect(cmpRes.status).toBe(200);
    expect(cmpRes.body.items).toHaveLength(2);
  });
});
