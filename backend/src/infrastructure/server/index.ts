import dotenv from "dotenv";
import { buildApp } from "../../adapters/inbound/http/app.js";
import { PostgresBankRepository, PostgresComplianceRepository, PostgresPoolRepository, PostgresRouteRepository } from "../../adapters/outbound/postgres/postgres-repositories.js";
import { ComplianceService } from "../../core/application/compliance-usecases.js";
import { RouteService } from "../../core/application/route-usecases.js";
import { pgPool } from "../db/pg.js";

dotenv.config();

const routeRepo = new PostgresRouteRepository(pgPool);
const complianceRepo = new PostgresComplianceRepository(pgPool);
const bankRepo = new PostgresBankRepository(pgPool);
const poolRepo = new PostgresPoolRepository(pgPool);

const routeService = new RouteService(routeRepo);
const complianceService = new ComplianceService(routeRepo, complianceRepo, bankRepo, poolRepo);

const app = buildApp({ routeService, complianceService });
const port = Number(process.env.PORT ?? 4000);

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`FuelEU backend listening on :${port}`);
});
