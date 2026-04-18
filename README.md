# ChronoVault: Event-Sourced Recovery Simulator

ChronoVault is a full-stack engineering demonstration of a generic deterministic crash recovery engine. The "Wallet" is merely the demo domain to showcase state reconstruction.

## Motivation
Traditional databases update state "in place". If a database table is corrupted, accidentally truncated, or wiped, the state is permanently lost. Event Sourcing radically changes this by treating an immutable, append-only **Event Log** as the absolute Source of Truth. The current live state (like a SQL table or a Cache) is merely a cached projection derived mathematically from those events. If the derived projection is ever lost, it can be instantaneously rebuilt!

## Architecture (Honest Demo Setup)
For maximum hackathon portability and instant execution without Docker overhead, ChronoVault implements:
- **Event Store (True Source)**: Local Prisma SQLite Database. Immutable append-only log.
- **Read Model (Projection)**: Local Prisma SQLite Database (`Wallet` projection table). Fast, disposable.
- **Speed Layer (Cache)**: Local Demo In-Memory Cache (JavaScript Map). Discardable.
- **Backend**: Node.js + Express + Prisma in TypeScript with strict CQRS command isolation.
- **Frontend Dashboard**: React + Vite + Tailwind CSS. Designed for real-time visual system health monitoring.

## System Capabilities
- **Generic Architecture**: Extensible beyond wallets to Inventory Logistics, E-commerce States, Security Auditing.
- **Snapshot Optimizer**: Takes intermittent state checkpoints to prevent replaying millions of events.
- **Deterministic Replay**: The core reducer `applyWalletEvent(state, event)` strictly rebuilds state parity mathematically.

## Zero-Dependency Setup Instructions
Because we run SQLite natively, there is no Docker overhead required!

1. **Backend Initialization:**
   ```bash
   cd backend
   npm install
   npx prisma generate
   npx prisma db push
   npm run dev
   ```

2. **Frontend Initialization:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Demonstration Story Flow
1. **Initialize Workflow**: Create an aggregate mapping.
2. **Execute Commands**: Trigger multiple domain events (deposits/withdrawals).
3. **Capture Checkpoint**: Click "Capture State Snapshot".
4. **Disaster Simulation**: Trigger **🚨 DESTROY DERIVED STATE**. 
5. **Validation**: The UI's System Parity monitor will go offline. The Cache Layer shows WIPED. Derived states are completely missing, but the Event Log remains fully pristine.
6. **Trigger Global Recovery**: The engine pulls the last snapshot, dynamically replays missing events, calculates exact parity, and reconstructs the SQLite Tables & In-Memory cache perfectly.

## Creating a Clean Submission Package
When submitting this locally for hackathons, you **must not** include `node_modules` folders, as they are massive and break cross-platform evaluations!

**On macOS / Linux:**
Run this in the root directory:
```bash
zip -r ChronoVault_Submission.zip . -x "**/node_modules/*" "**/dist/*" "**/.git/*" "**/.env"
```

**On Windows (PowerShell):**
```powershell
Compress-Archive -Path backend, frontend, README.md, docker-compose.yml -DestinationPath ChronoVault_Submission.zip
```
*(Make sure to manually delete `node_modules` folders inside `backend/` and `frontend/` before compressing on Windows if `Compress-Archive` struggles with exclusions).*
