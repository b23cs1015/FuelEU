# AI Agent Workflow Log

## Agents Used

- OpenAI Codex (primary coding/refactoring/testing assistant)

## Prompts & Outputs

- Example 1
  - Prompt: "Scaffold backend and frontend with hexagonal architecture for FuelEU assignment, include routes/comparison/cb/banking/pooling."
  - Generated output: initial folder structure, core domain models, and service classes for route/compliance logic.
  - Snippet:
    ```ts
    export interface RouteRepository {
      list(filters?: { vesselType?: string; fuelType?: string; year?: number }): Promise[Route[]];
      setBaseline(routeId: string): Promise[void];
    }
    ```
- Example 2
  - Prompt refinement: "Fix API layering issue: remove direct adapter state access from HTTP layer and expose service method."
  - Generated output: introduced `bankRecords()` in `ComplianceService` and updated `/banking/records` endpoint to call it.
  - Snippet:
    ```ts
    app.get("/banking/records", async (req, res, next) => {
      const { shipId, year } = schema.parse(req.query);
      const data = await services.complianceService.bankRecords(shipId, year);
      res.json(data);
    });
    ```

## Validation / Corrections

- Manually reviewed domain equations and validation rules:
  - CB calculation formula
  - Banking constraints (positive-only banking, over-apply protection)
  - Pooling constraints (`sum >= 0`, deficit ship not worse, surplus ship not negative)
- Corrected one architectural issue where HTTP route accessed a service private dependency.
- Added unit and integration tests for core use-cases and endpoint behavior.

## Observations

- Agent saved time creating boilerplate (ports, DTOs, handlers, configs).
- Most useful in rapid refactors and maintaining architecture consistency.
- Needed human correction on one layering detail and final API contract polishing.

## Best Practices Followed

- Generated domain-first code, then adapters.
- Added tests immediately after implementing core logic.
- Used iterative prompt refinements for correctness and separation-of-concerns checks.
