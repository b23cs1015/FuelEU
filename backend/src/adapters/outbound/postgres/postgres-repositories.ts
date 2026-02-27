import { Pool } from "pg";
import { BankEntry, ComplianceSnapshot, PoolMemberResult } from "../../../core/domain/compliance.js";
import { Route } from "../../../core/domain/route.js";
import { BankRepository, ComplianceRepository, PoolRepository, RouteRepository } from "../../../core/ports/repositories.js";

export class PostgresRouteRepository implements RouteRepository {
  constructor(private readonly db: Pool) {}

  async list(filters?: { vesselType?: string; fuelType?: string; year?: number }): Promise<Route[]> {
    const where: string[] = [];
    const values: Array<string | number> = [];

    if (filters?.vesselType) {
      values.push(filters.vesselType);
      where.push(`vessel_type = $${values.length}`);
    }
    if (filters?.fuelType) {
      values.push(filters.fuelType);
      where.push(`fuel_type = $${values.length}`);
    }
    if (filters?.year) {
      values.push(filters.year);
      where.push(`year = $${values.length}`);
    }

    const clause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
    const result = await this.db.query(
      `SELECT id, route_id, ship_id, vessel_type, fuel_type, year, ghg_intensity, fuel_consumption, distance, total_emissions, is_baseline
       FROM routes ${clause} ORDER BY route_id`,
      values
    );

    return result.rows.map((r) => ({
      id: r.id,
      routeId: r.route_id,
      shipId: r.ship_id,
      vesselType: r.vessel_type,
      fuelType: r.fuel_type,
      year: r.year,
      ghgIntensity: Number(r.ghg_intensity),
      fuelConsumption: Number(r.fuel_consumption),
      distance: Number(r.distance),
      totalEmissions: Number(r.total_emissions),
      isBaseline: r.is_baseline
    }));
  }

  async setBaseline(routeId: string): Promise<void> {
    await this.db.query("UPDATE routes SET is_baseline = false");
    await this.db.query("UPDATE routes SET is_baseline = true WHERE route_id = $1", [routeId]);
  }
}

export class PostgresComplianceRepository implements ComplianceRepository {
  constructor(private readonly db: Pool) {}

  async saveSnapshot(snapshot: ComplianceSnapshot): Promise<void> {
    await this.db.query(
      `INSERT INTO ship_compliance (ship_id, year, cb_gco2eq)
       VALUES ($1, $2, $3)
       ON CONFLICT (ship_id, year)
       DO UPDATE SET cb_gco2eq = EXCLUDED.cb_gco2eq`,
      [snapshot.shipId, snapshot.year, snapshot.cbGco2eq]
    );
  }

  async getSnapshot(shipId: string, year: number): Promise<ComplianceSnapshot | null> {
    const result = await this.db.query("SELECT ship_id, year, cb_gco2eq FROM ship_compliance WHERE ship_id = $1 AND year = $2", [
      shipId,
      year
    ]);
    if (result.rowCount === 0) return null;
    const row = result.rows[0];
    return { shipId: row.ship_id, year: row.year, cbGco2eq: Number(row.cb_gco2eq) };
  }
}

export class PostgresBankRepository implements BankRepository {
  constructor(private readonly db: Pool) {}

  async list(shipId: string, year: number): Promise<BankEntry[]> {
    const result = await this.db.query(
      "SELECT id, ship_id, year, amount_gco2eq FROM bank_entries WHERE ship_id = $1 AND year = $2 ORDER BY id",
      [shipId, year]
    );
    return result.rows.map((row) => ({
      id: row.id,
      shipId: row.ship_id,
      year: row.year,
      amountGco2eq: Number(row.amount_gco2eq)
    }));
  }

  async total(shipId: string, year: number): Promise<number> {
    const result = await this.db.query("SELECT COALESCE(SUM(amount_gco2eq), 0) AS total FROM bank_entries WHERE ship_id = $1 AND year = $2", [
      shipId,
      year
    ]);
    return Number(result.rows[0].total);
  }

  async create(shipId: string, year: number, amountGco2eq: number): Promise<void> {
    await this.db.query("INSERT INTO bank_entries (ship_id, year, amount_gco2eq) VALUES ($1, $2, $3)", [shipId, year, amountGco2eq]);
  }

  async consume(shipId: string, year: number, amountGco2eq: number): Promise<void> {
    await this.db.query("INSERT INTO bank_entries (ship_id, year, amount_gco2eq) VALUES ($1, $2, $3)", [shipId, year, -amountGco2eq]);
  }
}

export class PostgresPoolRepository implements PoolRepository {
  constructor(private readonly db: Pool) {}

  async createPool(year: number, members: PoolMemberResult[]): Promise<number> {
    const poolResult = await this.db.query("INSERT INTO pools (year) VALUES ($1) RETURNING id", [year]);
    const poolId: number = poolResult.rows[0].id;
    for (const m of members) {
      await this.db.query(
        "INSERT INTO pool_members (pool_id, ship_id, cb_before, cb_after) VALUES ($1, $2, $3, $4)",
        [poolId, m.shipId, m.cbBefore, m.cbAfter]
      );
    }
    return poolId;
  }
}
