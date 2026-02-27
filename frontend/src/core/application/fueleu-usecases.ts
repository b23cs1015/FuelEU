import { FuelEuApiPort } from "../ports/fueleu-api-port";

export class FuelEuUseCases {
  constructor(private readonly api: FuelEuApiPort) {}

  listRoutes(filters?: { vesselType?: string; fuelType?: string; year?: number }) {
    return this.api.getRoutes(filters);
  }

  setBaseline(routeId: string) {
    return this.api.setBaseline(routeId);
  }

  getComparison() {
    return this.api.getComparison();
  }

  computeCb(shipId: string, year: number) {
    return this.api.getCb(shipId, year);
  }

  adjustedCb(shipId: string, year: number) {
    return this.api.getAdjustedCb(shipId, year);
  }

  bankSurplus(payload: { shipId: string; year: number; amount?: number }) {
    return this.api.bankSurplus(payload);
  }

  applyBanked(payload: { shipId: string; year: number; amount: number }) {
    return this.api.applyBanked(payload);
  }

  bankRecords(shipId: string, year: number) {
    return this.api.getBankRecords(shipId, year);
  }

  createPool(payload: { year: number; members: Array<{ shipId: string; cb: number }> }) {
    return this.api.createPool(payload);
  }
}
