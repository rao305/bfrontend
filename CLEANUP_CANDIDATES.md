# Cleanup Candidates (Review Before Publishing)

This file lists likely unused or legacy files that can be removed or archived. Please review and confirm before deletion.

## CLI/Frontend New Flow
- Kept: `cli_server.py`, `start_cli.py`, `src/pages/AIAssistant.tsx`, `src/services/backendService.ts`, `src/pages/Settings.tsx`
- Frontend directly calls `http://localhost:8001` (no SDK-based provider calls)

## Likely Legacy or Redundant

- `start-simple.js`
  - Purpose: Starts a Node backend and Vite frontend together
  - Status: Not used in the CLI-driven flow
  - Action: Remove or archive

- `start_api.sh` and `scripts/start_api.sh`
  - Purpose: Start FastAPI gateway and run DB checks/migrations
  - Status: Optional; not required for CLI-driven flow
  - Action: Keep if you still use API gateway; otherwise archive

- `api_gateway/*` (FastAPI gateway)
  - Purpose: Legacy structured QA/RAG bridge
  - Status: Optional; not required for CLI-driven flow
  - Action: Keep only if still used in parallel; otherwise archive

- `backend/` Node service and scripts
  - Purpose: Express backend APIs (settings, advisor, etc.)
  - Status: Frontend now bypasses backend for AI and talks to CLI server directly
  - Action: If not used for any non-AI features, archive or remove

- Doc files describing prior architectures (examples)
  - `AI_CLEANUP_SUMMARY.md`, `SIMPLE_KNOWLEDGE_SYSTEM_IMPLEMENTATION.md`, `RAG_ON_RUNBOOK.md`, `DEPLOYMENT_NOTES.md`, `IMPLEMENTATION_SUMMARY.md`, etc.
  - Purpose: Historical references and reports
  - Status: Keep selectively; move to `/docs/archive/`
  - Action: Curate and archive

- Tests targeting old flows
  - Many `test_*.js/py` and `test_*.cjs` files target prior routing/backends
  - Action: Keep E2E/UI tests for the new CLI flow; archive or delete others after confirming redundancy

- `api_gateway/cli_integration.py`
  - Purpose: Bridge to external CLI path
  - Status: Not required by `cli_server.py` used in the new flow
  - Action: Archive

- Environment validators and old contexts
  - `lib/env.ts`, `src/utils/envValidation.ts`, and any frontend key contexts
  - Status: Keep general env validation; remove any frontend API-key storage modules if still present
  - Action: Confirm no API keys persist in frontend; remove dead code

## Large Data Files

- `src/data/purdue_courses_complete.json`
  - Purpose: Large dataset
  - Action: If unused by current UI, move to `/data/` or remove

## Monorepo subapps

- `mono/*`, `auth-service/*`
  - Purpose: Additional apps/services
  - Action: If not publishing them, split into separate repos or move to `/archive/`

## How to Proceed Safely

1. Create `/docs/archive/` and move legacy docs there
2. Tag a commit `pre-cleanup` and push
3. Delete or archive the candidates in a new branch
4. Run `npm run build` and quick UI checks
5. Verify CLI server flow end-to-end
6. Merge when satisfied
