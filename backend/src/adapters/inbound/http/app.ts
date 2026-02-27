import express from "express";
import cors from "cors";
import { z } from "zod";
import { RouteService } from "../../../core/application/route-usecases.js";
import { ComplianceService } from "../../../core/application/compliance-usecases.js";
import { DomainError } from "../../../shared/errors.js";
import { DEFAULT_TARGET_INTENSITY } from "../../../core/application/constants.js";

export function buildApp(services: { routeService: RouteService; complianceService: ComplianceService }) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) => res.json({ ok: true }));

  app.get("/routes", async (req, res, next) => {
    try {
      const filters = {
        vesselType: req.query.vesselType?.toString(),
        fuelType: req.query.fuelType?.toString(),
        year: req.query.year ? Number(req.query.year) : undefined
      };
      const routes = await services.routeService.list(filters);
      res.json(routes);
    } catch (error) {
      next(error);
    }
  });

  app.post("/routes/:routeId/baseline", async (req, res, next) => {
    try {
      await services.routeService.setBaseline(req.params.routeId);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  });

  app.get("/routes/comparison", async (_req, res, next) => {
    try {
      const target = Number(process.env.TARGET_INTENSITY ?? DEFAULT_TARGET_INTENSITY);
      const data = await services.routeService.comparison(target);
      res.json({ targetIntensity: target, items: data });
    } catch (error) {
      next(error);
    }
  });

  app.get("/compliance/cb", async (req, res, next) => {
    try {
      const schema = z.object({ shipId: z.string(), year: z.coerce.number() });
      const { shipId, year } = schema.parse(req.query);
      const data = await services.complianceService.computeCb(shipId, year);
      res.json(data);
    } catch (error) {
      next(error);
    }
  });

  app.get("/compliance/adjusted-cb", async (req, res, next) => {
    try {
      const schema = z.object({ shipId: z.string(), year: z.coerce.number() });
      const { shipId, year } = schema.parse(req.query);
      const data = await services.complianceService.adjustedCb(shipId, year);
      res.json(data);
    } catch (error) {
      next(error);
    }
  });

  app.get("/banking/records", async (req, res, next) => {
    try {
      const schema = z.object({ shipId: z.string(), year: z.coerce.number() });
      const { shipId, year } = schema.parse(req.query);
      const data = await services.complianceService.bankRecords(shipId, year);
      res.json(data);
    } catch (error) {
      next(error);
    }
  });

  app.post("/banking/bank", async (req, res, next) => {
    try {
      const schema = z.object({ shipId: z.string(), year: z.number(), amount: z.number().optional() });
      const payload = schema.parse(req.body);
      const data = await services.complianceService.bankSurplus(payload.shipId, payload.year, payload.amount);
      res.json(data);
    } catch (error) {
      next(error);
    }
  });

  app.post("/banking/apply", async (req, res, next) => {
    try {
      const schema = z.object({ shipId: z.string(), year: z.number(), amount: z.number().positive() });
      const payload = schema.parse(req.body);
      const data = await services.complianceService.applyBanked(payload.shipId, payload.year, payload.amount);
      res.json(data);
    } catch (error) {
      next(error);
    }
  });

  app.post("/pools", async (req, res, next) => {
    try {
      const schema = z.object({
        year: z.number(),
        members: z.array(z.object({ shipId: z.string(), cb: z.number() })).min(2)
      });
      const payload = schema.parse(req.body);
      const data = await services.complianceService.createPool(payload.year, payload.members);
      res.status(201).json(data);
    } catch (error) {
      next(error);
    }
  });

  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "ValidationError", details: error.flatten() });
    }
    if (error instanceof DomainError) {
      return res.status(422).json({ error: error.message });
    }
    return res.status(500).json({ error: "InternalServerError" });
  });

  return app;
}
