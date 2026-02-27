import { RouteComparison } from "../domain/route.js";
import { RouteRepository } from "../ports/repositories.js";
import { DomainError } from "../../shared/errors.js";

export class RouteService {
  constructor(private readonly routeRepo: RouteRepository) {}

  list(filters?: { vesselType?: string; fuelType?: string; year?: number }) {
    return this.routeRepo.list(filters);
  }

  async setBaseline(routeId: string): Promise<void> {
    await this.routeRepo.setBaseline(routeId);
  }

  async comparison(targetIntensity: number): Promise<RouteComparison[]> {
    const routes = await this.routeRepo.list();
    const baseline = routes.find((r) => r.isBaseline);

    if (!baseline) {
      throw new DomainError("Baseline route not set");
    }

    return routes.map((route) => {
      const percentDiff = ((route.ghgIntensity / baseline.ghgIntensity) - 1) * 100;
      return {
        routeId: route.routeId,
        ghgIntensity: route.ghgIntensity,
        percentDiff: Number(percentDiff.toFixed(2)),
        compliant: route.ghgIntensity <= targetIntensity,
        isBaseline: route.isBaseline
      };
    });
  }
}
