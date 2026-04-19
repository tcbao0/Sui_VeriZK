# DeSciHub — Deployment Guide

## Overview

DeSciHub has three deployment targets:

| Service | Platform | Purpose |
|---|---|---|
| **Frontend** | Vercel | Next.js web app |
| **Relayer** | Railway / Fly.io | Gas sponsor server |
| **Contracts** | Sui testnet | Smart contracts |

---

## Prerequisites

- Node.js 20+
- Rust + Cargo (for circom)
- Sui CLI (`cargo install --git https://github.com/MystenLabs/sui --tag devnet-v1.10.0 --bins`)
- GitHub account (for CI/CD)
- Vercel account (for frontend)
- Railway account (for relayer)

---

## Step 1 — Generate Environment Files

```bash
# Generate all .env files from .example templates
./scripts/generate_demo_env.sh

# Set your relayer secret key (64 hex chars, with 0x prefix)
# NEVER commit this key to version control!
```

**Required manual updates after generating `.env` files:**

```
relayer/.env
  RELAYER_SECRET_KEY=0xYOUR_SECRET_KEY_HERE
  PACKAGE_ID=0x...         # set after contract deployment
  VERIFIER_OBJECT_ID=0x...  # set after contract deployment

frontend/.env.local
  NEXT_PUBLIC_PACKAGE_ID=0x...  # set after contract deployment
  NEXT_PUBLIC_MERKLE_ROOT=...   # set by npm run setup:merkle
```

---

## Step 2 — Generate Merkle Tree

```bash
npm run setup:merkle
```

This outputs `zk/build/merkle_proofs.json` and sets `NEXT_PUBLIC_MERKLE_ROOT` in `frontend/.env.local`.

**Important:** The merkle root is also used in the `VerifierConfig` object on-chain. Update the contract if the reviewer list changes.

### Demo Reviewer Wallets For Judging

If you want to ship a fixed demo committee for judges, generate five dedicated reviewer wallets first:

```bash
npm run setup:demo-reviewers
```

This writes two local-only files under `demo-wallets/`:

- `reviewer-wallets.testnet.json` — the five wallet addresses plus importable private keys
- `reviewer-addresses.env` — the same five addresses in env format

Then:

1. fund those five addresses with a small amount of SUI on testnet
2. regenerate the Merkle committee artifacts
3. recreate `VerifierConfig` on-chain
4. deploy frontend + relayer using the new root and verifier object

`demo-wallets/` is intentionally gitignored. Share those keys privately with judges; do not commit them.

---

## Step 3 — Setup ZK Circuit

```bash
cd zk
npm install
npm run setup          # trusted setup (downloads ~2.5GB ptau)
npm run contribute     # contribute to ceremony
npm run export-vkey    # export verification_key.json
```

Copy artifacts to frontend:

```bash
cp zk/build/verification_key.json frontend/public/zk/
cp zk/build/reviewer_auth_js/reviewer_auth.wasm frontend/public/zk/
cp zk/build/reviewer_auth_final.zkey frontend/public/zk/
```

In CI, this is automated via `.github/workflows/deploy.yml`.

---

## Step 4 — Deploy Smart Contracts

```bash
./scripts/deploy_contract.sh testnet
```

This script now does three things together:

- publishes the Move package
- converts `zk/build/verification_key.json` into Sui-compatible `PreparedVerifyingKey` bytes
- creates the on-chain `VerifierConfig` with the current `NEXT_PUBLIC_MERKLE_ROOT`

**Important:** `VerifierConfig` no longer accepts a base64-encoded JSON verification key. It must be created from Groth16 prepared-key bytes in the format expected by `sui::groth16::pvk_from_bytes`.

On Windows, the verification-key conversion step requires a working Rust linker. If the script reports `link.exe` missing, install Visual Studio Build Tools with the C++ workload or use a Rust GNU toolchain/target with an available linker.

Save the **Package ID** and **VerifierConfig Object ID** from the script output.

Update your `.env` files:

```bash
# relayer/.env
PACKAGE_ID=0x<package_id_from_output>
VERIFIER_OBJECT_ID=0x<verifier_object_id_from_output>

# frontend/.env.local
NEXT_PUBLIC_PACKAGE_ID=0x<package_id_from_output>
```

---

## Step 5 — Fund the Relayer

The relayer wallet must have SUI to pay for gas fees. Send at least **10 SUI** to the relayer address (shown on startup via `npm run dev` in relayer).

```bash
# Check relayer address
curl http://localhost:3001/health | jq '.relayer.address'

# Send SUI (via Sui CLI or Sui wallet)
sui client transfer-sui \
  --to <relayer_address> \
  --amount 10000000000 \
  --network testnet
```

---

## Step 6 — Deploy Frontend to Vercel

### Option A — Via Vercel CLI (recommended for testing)

```bash
cd frontend
npx vercel --prod
```

### Option B — Via GitHub integration

1. Push code to GitHub
2. Connect repo to Vercel dashboard
3. Set environment variables in Vercel project settings:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUI_NETWORK` | `testnet` |
| `NEXT_PUBLIC_PACKAGE_ID` | `0x...` (from Step 4) |
| `NEXT_PUBLIC_RELAYER_URL` | `https://your-relayer.up.railway.app` |
| `NEXT_PUBLIC_WALRUS_AGGREGATOR` | `https://aggregator.walrus-testnet.walrus.space` |
| `NEXT_PUBLIC_WALRUS_PUBLISHER` | `https://publisher.walrus-testnet.walrus.space` |
| `NEXT_PUBLIC_MERKLE_ROOT` | from `npm run setup:merkle` |
| `NEXT_PUBLIC_ZK_WASM_PATH` | `/zk/reviewer_auth.wasm` |
| `NEXT_PUBLIC_ZK_PROVING_KEY` | `/zk/reviewer_auth_final.zkey` |
| `NEXT_PUBLIC_VERIFICATION_KEY_URL` | `/zk/verification_key.json` |

4. Deploy

---

## Step 7 — Deploy Relayer to Railway

### Option A — Via Railway CLI

```bash
cd relayer
railway login
railway init
railway up
railway domain  # get the relayer URL
```

### Option B — Via GitHub integration

Connect `relayer/` directory to Railway via the Railway dashboard. Set environment variables:

| Variable | Value |
|---|---|
| `RELAYER_SECRET_KEY` | `0x...` (never expose) |
| `RELAYER_NETWORK` | `testnet` |
| `SUI_RPC_URL` | `https://rpc.testnet.sui.io:443` |
| `PACKAGE_ID` | `0x...` |
| `VERIFIER_OBJECT_ID` | `0x...` |
| `GAS_BUDGET` | `100000000` (0.1 SUI) |
| `RELAYER_PORT` | `3001` |
| `ALLOWED_ORIGIN` | `https://your-frontend.vercel.app` |
| `LOG_LEVEL` | `info` |
| `MAX_COMMENT_LENGTH` | `500` |

Update `NEXT_PUBLIC_RELAYER_URL` in Vercel frontend settings to the Railway domain.

---

## CI/CD Pipeline

The `.github/workflows/deploy.yml` pipeline runs on every push to `main`:

```
push → [validate] ─────────────────┐
           └ [zk-build] ────────────┼─ [frontend-build] → Vercel
                                    └─ [relayer-build]  → Railway + GHCR
```

**Required GitHub Secrets:**

```
VERCEL_TOKEN
VERCEL_ORG_ID
VERCEL_PROJECT_ID
RAILWAY_TOKEN
RELAYER_SECRET_KEY
PACKAGE_ID
VERIFIER_OBJECT_ID
```

---

## Local Development

```bash
# Install all dependencies
npm install

# Generate .env files
./scripts/generate_demo_env.sh

# Generate Merkle tree + ZK keys
npm run setup:merkle
cd zk && npm run setup && npm run contribute && cd ..

# Start frontend (port 3000)
cd frontend && npm run dev

# Start relayer (port 3001) — in a separate terminal
cd relayer && npm run dev
```

For a judging/demo setup, generate the five reviewer wallets with `npm run setup:demo-reviewers` and import the resulting keys from `demo-wallets/reviewer-wallets.testnet.json` into the Sui wallet extension.

---

## Security Checklist

- [ ] `RELAYER_SECRET_KEY` is set via environment variable (never in code)
- [ ] `.env` files are in `.gitignore`
- [ ] `.env.local` is in `.gitignore`
- [ ] `relayer/.env` is in `.gitignore`
- [ ] Relayer has at least 10 SUI for gas sponsorship
- [ ] Vercel `ALLOWED_ORIGIN` restricts CORS to your frontend domain
- [ ] `NEXT_PUBLIC_*` vars only contain public data (package ID, URLs, merkle root)

---

## Walrus Testnet Limitations

- Testnet blobs may be deleted after ~7 days
- Do not use testnet for production data
- Always check blob availability before displaying links

---

## Troubleshooting

### "ZK proof verification failed" on-chain
- Check that `NEXT_PUBLIC_MERKLE_ROOT` matches the `VerifierConfig` merkle_root
- Check that `NEXT_PUBLIC_PACKAGE_ID` is the correct deployed package
- Recreate `VerifierConfig` with `./scripts/deploy_contract.sh testnet` after any reviewer-list or circuit-key change

### "Relayer balance too low"
- Fund the relayer wallet with at least 1 SUI

### "File not found on Walrus"
- Testnet blobs may have expired — re-upload the PDF

### "No wallet found"
- Install the Sui Wallet browser extension
