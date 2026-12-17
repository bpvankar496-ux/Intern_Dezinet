# Deployment (Docker)
```
copy .env.example .env
docker compose up --build
```
Web: http://localhost:3000/dashboard, GraphQL: http://localhost:4000/

- Workflows persist (SQLite) in the `wf-data` volume. Put your LLM key in `.env`.
- Before `docker compose up`, run `npm install @xyflow/react @dagrejs/dagre yaml` and `npm install -D vitest jsdom @testing-library/react @testing-library/dom` once in `apps/web`.
- `NEXT_PUBLIC_GRAPHQL_URL` is baked in at build time and called from the browser. On a server, set it to
  the public gateway URL and rebuild `web`.
- Only `web` and `api-gateway` ports are published; the AI service is internal.
- Before going public, add authentication and restrict CORS on the gateway.
- Set a strong password policy for real users and serve over HTTPS (login tokens travel in a header).
- Back up the `wf-data` volume: it holds the SQLite database and the token-signing secret.
- CORS is open on the gateway (Apollo default); restrict it to your web domain before going public.
