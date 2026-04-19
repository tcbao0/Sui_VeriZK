# DeSciHub — AI Coding Instructions

## Project Overview
DeSciHub is a zero-knowledge anonymous peer review system on Sui blockchain.
Reviewers prove membership in a committee using Groth16 ZK proofs without revealing identity.
See `docs/00_PROJECT_ANALYSIS.md` for full architecture.

## Phase Implementation Order
1. **Phase 1 (this file)** — Project structure & scaffolding ← YOU ARE HERE
2. Phase 2 — Sui Move Smart Contracts
3. Phase 3 — ZK Circuit (Circom + snarkjs)
4. Phase 4 — Relayer Server (Node.js + Express)
5. Phase 5 — Frontend (Next.js + TypeScript)
6. Phase 6 — Walrus Integration
7. Phase 7 — Build & Deploy

## Phase Prompts
Each phase has a detailed prompt in `docs/XX_PHASE*.md`.
Read the relevant prompt before implementing each phase.

## Code Conventions

### Sui Move
- Use `sui::groth16` for ZK verification (built-in native module)
- Use `sui::clock::timestamp_ms()` for deadline checks
- Use `sui::event::emit()` for comments (stored cheaply)
- Paper is a Shared Object (anyone can vote after verification)
- All entry functions must be `public entry`
- Friend modules declared in `desci_hub.move`

### TypeScript (Frontend & Relayer)
- Strict mode enabled (`strict: true` in tsconfig)
- Import types from `@/types` (frontend) or `./types` (relayer)
- No `any` — use `unknown` + type narrowing
- Wallet connection via `@mysten/dapp-kit`

### Naming Conventions
- Move: snake_case for functions/variables, PascalCase for structs
- TypeScript: camelCase, PascalCase for types/components
- ZK Circuit: snake_case

## Workflow Per Phase
1. Read the phase prompt in `docs/`
2. Reference `docs/00_PROJECT_ANALYSIS.md` for context
3. Implement the code
4. Update the checklist in the phase prompt (mark ✅)
5. Run `npm run lint` and `npm run build` before reporting done

## Security Rules (NEVER violate)
- NEVER commit secret keys or .env files
- NEVER verify ZK proof only in frontend — must be on-chain
- Validate ALL inputs at both frontend AND backend
- Relayer secret key stays server-side only

## Project Structure
```
contracts/sources/   — Sui Move smart contracts
frontend/src/        — Next.js frontend
relayer/src/        — Node.js relayer server
zk/circuits/        — Circom ZK circuits
docs/               — Phase prompts & analysis
scripts/            — Deployment & utility scripts
```

## Key Dependencies
- Frontend: `@mysten/dapp-kit`, `@mysten/sui.js`, `snarkjs`, `next`
- Relayer: `@mysten/sui.js`, `express`, `zod`
- ZK: `circom`, `circomlib`, `snarkjs`
- Contract: Sui framework (groth16, clock, event modules)
