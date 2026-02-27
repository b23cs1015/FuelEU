import { useMemo } from "react";
import { FuelEuUseCases } from "../../core/application/fueleu-usecases";
import { HttpFuelEuApi } from "../infrastructure/http-fueleu-api";

export function useFuelEu() {
  return useMemo(() => new FuelEuUseCases(new HttpFuelEuApi()), []);
}
