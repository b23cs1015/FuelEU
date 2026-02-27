# Reflection on AI-Assisted Development

Using AI agents accelerated this assignment most in scaffolding and repetitive code generation. I moved faster on setup-heavy tasks (folder structures, DTOs, interfaces, route handlers, and config files) and spent more time on business logic correctness, which is where engineering judgment mattered most.

The biggest efficiency gain was iterative refinement: generate first draft, validate assumptions, then patch targeted issues. This workflow reduced context-switching and made it easier to preserve architectural boundaries in a hexagonal design.

The main limitation was that generated code can blur boundaries if not reviewed carefully. I caught one example where the HTTP layer indirectly reached into service internals. Fixing that reinforced that AI output must be validated against architecture rules, not just syntax.

If repeating this project, I would improve by:

1. Adding contract tests between frontend adapter and backend API schemas.
2. Introducing database transaction handling for pool creation and banking operations.
3. Expanding edge-case tests around mixed-year pooling and multiple bank applications.

Overall, AI provided significant velocity for implementation, while manual validation remained essential for correctness and architecture integrity.
