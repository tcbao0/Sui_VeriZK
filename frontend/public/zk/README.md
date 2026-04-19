# ZK Build Artifacts

This directory should contain the following files after running ZK setup:

```
public/zk/
├── reviewer_auth.wasm          ← WASM module for browser proving (from zk/build/reviewer_auth_js/)
├── reviewer_auth_final.zkey    ← Proving key (from zk/build/)
└── verification_key.json      ← Verification key (from zk/build/)
```

To set up:
```bash
cd zk
./setup_zk.sh  # Downloads ptau, compiles circuit, runs trusted setup

# Copy artifacts
cp build/reviewer_auth_js/reviewer_auth.wasm ../frontend/public/zk/
cp build/reviewer_auth_final.zkey ../frontend/public/zk/
cp build/verification_key.json ../frontend/public/zk/
```
