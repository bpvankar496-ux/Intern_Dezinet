# Next Tasks — AI Workflow Generation Engine ($repo)

- **Repository:** https://git.ciksha.com/@dezinet/ai-workflow-generation-engine
- **Branches:** 5
- **Active Interns (actually worked via PRs):** 2 (@bhoomika, @m7hiii)

## Current PR Status
- **PR #4** [Open] by @m7hiii: Add DAG validator
- **PR #3** [Open] by @m7hiii: Add workflow schema (Pydantic)
- **PR #2** [Merged] by @bhoomika: Add login, register and API gateway
- **PR #1** [Merged] by @bhoomika: Add landing page

## Next Tasks (3-Tier Architecture)
All development must follow: **Frontend (Next.js/React) → API Gateway (REST/GraphQL) → Backend Service (gRPC + .proto)**

1. **Documentation & Architecture (docs/ARCHITECTURE.md):**
   - Ensure Markdown docs exist in docs/ and clearly define the Frontend, API Gateway, and gRPC Backend Service boundaries.
2. **Define .proto Contract (proto/service.proto):**
   - Define CheckHealth RPC and 1–2 core domain RPCs specific to **AI Workflow Generation Engine**.
3. **Backend Service (ackend-service/):**
   - Implement the gRPC server for CheckHealth and your core domain RPC(s).
4. **API Gateway (pi-gateway/):**
   - Expose REST or GraphQL endpoints that call ackend-service over **gRPC**.
5. **Frontend (rontend/):**
   - Build a minimal UI page connected to pi-gateway/ (never calling ackend-service directly).

> Coordinate in your repository's **Team Chat** tab on git.ciksha.com so teammates don't duplicate PRs.
