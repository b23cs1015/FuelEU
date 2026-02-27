import { FuelEuApiPort } from "../../core/ports/fueleu-api-port";
import { ComparisonItem, ComplianceSnapshot, PoolMember, PoolMemberResult, Route } from "../../core/domain/types";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({ error: "Request failed" }));
    throw new Error(data.error ?? "Request failed");
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export class HttpFuelEuApi implements FuelEuApiPort {
  async getRoutes(filters?: { vesselType?: string; fuelType?: string; year?: number }): Promise<Route[]> {
    const params = new URLSearchParams();
    if (filters?.vesselType) params.set("vesselType", filters.vesselType);
    if (filters?.fuelType) params.set("fuelType", filters.fuelType);
    if (filters?.year) params.set("year", String(filters.year));
    const suffix = params.toString() ? `?${params.toString()}` : "";
    return request<Route[]>(`/routes${suffix}`);
  }

  setBaseline(routeId: string): Promise<void> {
    return request<void>(`/routes/${routeId}/baseline`, { method: "POST" });
  }

  getComparison(): Promise<{ targetIntensity: number; items: ComparisonItem[] }> {
    return request(`/routes/comparison`);
  }

  getCb(shipId: string, year: number): Promise<ComplianceSnapshot> {
    return request(`/compliance/cb?shipId=${shipId}&year=${year}`);
  }

  getAdjustedCb(shipId: string, year: number): Promise<ComplianceSnapshot> {
    return request(`/compliance/adjusted-cb?shipId=${shipId}&year=${year}`);
  }

  getBankRecords(shipId: string, year: number): Promise<Array<{ id: number; amountGco2eq: number }>> {
    return request(`/banking/records?shipId=${shipId}&year=${year}`);
  }

  bankSurplus(payload: { shipId: string; year: number; amount?: number }): Promise<{ cbBefore: number; cbAfter: number; banked: number }> {
    return request("/banking/bank", { method: "POST", body: JSON.stringify(payload) });
  }

  applyBanked(payload: { shipId: string; year: number; amount: number }): Promise<{ cbBefore: number; cbAfter: number; applied: number }> {
    return request("/banking/apply", { method: "POST", body: JSON.stringify(payload) });
  }

  createPool(payload: { year: number; members: PoolMember[] }): Promise<{ poolId: number; sum: number; members: PoolMemberResult[] }> {
    return request("/pools", { method: "POST", body: JSON.stringify(payload) });
  }
}
