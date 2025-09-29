# CLI Integration Progress (Current System)

This document tracks the current state of the CLI-driven integration. The frontend UI connects to the local CLI server; no API keys are stored in the frontend.

## System Architecture

- Terminal 1: CLI Server (with API key)
  - Command:
    ```powershell
    cd "C:\Users\raoro\OneDrive\Desktop\bfrontend-main"
    python start_cli.py
    ```
  - Runs at: `http://localhost:8001`
  - Handles provider selection (Gemini/OpenAI) and API key entry

- Terminal 2: Frontend (Vite)
  - Command:
    ```powershell
    cd "C:\Users\raoro\OneDrive\Desktop\bfrontend-main"
    npm run dev
    ```
  - Runs at: `http://localhost:3000`
  - Sends queries to `http://localhost:8001/query`

## Key Files

- CLI server: `cli_server.py`
- CLI launcher: `start_cli.py`
- Frontend chat UI: `src/pages/AIAssistant.tsx`
- Frontend integration: `src/services/backendService.ts`
- Settings/health UI: `src/pages/Settings.tsx`
- Docs: `README.md`, `API_KEY_GUIDE.md`

## Provider Setup

- Gemini: create key at `https://makersuite.google.com/app/apikey` (keys start with `AIzaSy`)
- OpenAI: create key at `https://platform.openai.com/api-keys` (keys start with `sk-`)
- Enter key when `start_cli.py` prompts; it’s kept in the CLI process (not saved to disk)

## Health Checks

- CLI health: `http://localhost:8001/health`
- Frontend → CLI request path: `http://localhost:8001/query`

## Test Results Snapshot

- CLI server starts and accepts provider selection + API key
- Frontend connects to CLI, sends/receives messages normally
- Frontend shows helpful error if CLI is not running

## Troubleshooting

- If you selected the wrong provider: restart CLI and re-enter key
- If network error: ensure frontend on `http://localhost:3000` and CLI on `http://localhost:8001`
- If model issues (e.g., Gemini): restart CLI and ensure supported model in underlying provider client

## Next Steps

- Optional: keep FastAPI gateway only if needed for experiments; it is not required for the new flow
- Continue UI enhancements; keep all AI processing in the CLI
