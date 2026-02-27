import { BankEntry, ComplianceSnapshot, PoolMemberResult } from "../domain/compliance.js";
import { Route } from "../domain/route.js";

export interface RouteRepository {
  list(filters?: { vesselType?: string; fuelType?: string; year?: number }): Promise<Route[]>;
  setBaseline(routeId: string): Promise<void>;
}

export interface ComplianceRepository {
  saveSnapshot(snapshot: ComplianceSnapshot): Promise<void>;
  getSnapshot(shipId: string, year: number): Promise<ComplianceSnapshot | null>;
}

export interface BankRepository {
  list(shipId: string, year: number): Promise<BankEntry[]>;
  total(shipId: string, year: number): Promise<number>;
  create(shipId: string, year: number, amountGco2eq: number): Promise<void>;
  consume(shipId: string, year: number, amountGco2eq: number): Promise<void>;
}

export interface PoolRepository {
  createPool(year: number, members: PoolMemberResult[]): Promise<number>;
}
