import { ComparisonItem, ComplianceSnapshot, PoolMember, PoolMemberResult, Route } from "../domain/types";

export interface FuelEuApiPort {
  getRoutes(filters?: { vesselType?: string; fuelType?: string; year?: number }): Promise<Route[]>;
  setBaseline(routeId: string): Promise<void>;
  getComparison(): Promise<{ targetIntensity: number; items: ComparisonItem[] }>;
  getCb(shipId: string, year: number): Promise<ComplianceSnapshot>;
  getAdjustedCb(shipId: string, year: number): Promise<ComplianceSnapshot>;
  getBankRecords(shipId: string, year: number): Promise<Array<{ id: number; amountGco2eq: number }>>;
  bankSurplus(payload: { shipId: string; year: number; amount?: number }): Promise<{ cbBefore: number; cbAfter: number; banked: number }>;
  applyBanked(payload: { shipId: string; year: number; amount: number }): Promise<{ cbBefore: number; cbAfter: number; applied: number }>;
  createPool(payload: { year: number; members: PoolMember[] }): Promise<{ poolId: number; sum: number; members: PoolMemberResult[] }>;
}
