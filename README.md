# ============================================
# DeSciHub - Decentralized Scientific Hub
# ============================================
# Zero-Knowledge Anonymous Peer Review System on Sui Blockchain

## Project Structure

```
DeSciHub/
├── contracts/          # Sui Move Smart Contracts
│   └── sources/
│       ├── paper.move       # Paper management & voting
│       ├── verifier.move    # ZK Proof verification
│       └── utils.move      # Helper utilities
│
├── relayer/           # Node.js Relayer Server
│   └── src/
│       ├── index.ts         # Entry point
│       ├── routes/         # API endpoints
│       ├── services/       # Business logic
│       ├── types/          # TypeScript types
│       └── utils/          # Utilities
│
├── frontend/          # Next.js Frontend
│   └── src/
│       ├── app/            # Next.js App Router
│       ├── components/      # UI Components
│       ├── lib/            # Wallet & blockchain utils
│       ├── hooks/          # Custom React hooks
│       └── types/          # TypeScript types
│
├── zk/                # Zero-Knowledge Circuits
│   └── circuits/
│       ├── reviewer_auth.circom   # Merkle Tree proof circuit
│       └── ...build/               # Compiled artifacts
│
├── scripts/           # Deployment & utility scripts
└── docs/             # Documentation
```

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Blockchain | Sui Move | Smart Contract, ZK Verification |
| ZK Proof | Circom + snarkjs | Anonymous reviewer verification |
| Storage | Walrus Protocol | Decentralized paper storage |
| Backend | Node.js + Express | Relayer / Gas Sponsor |
| Frontend | Next.js + TypeScript | UI + Web3 interaction |
| Wallet | @mysten/dapp-kit | Sui wallet connection |

## Quick Links

- [Sui Docs](https://docs.sui.io/)
- [Circom Docs](https://docs.circom.io/)
- [snarkjs](https://github.com/iden3/snarkjs)
- [Walrus](https://docs.walrus.space/)
- [Mysten Labs](https://www.mystenlabs.com/)
