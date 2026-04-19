const fs = require('fs');
const path = require('path');
const snarkjs = require('snarkjs');
const { poseidonHash } = require('./merkle_helpers');

const DEMO_PAPER_ID = '0x9999999999999999999999999999999999999999999999999999999999999999';

function toFieldString(value) {
  if (typeof value === 'number') {
    return value.toString();
  }

  if (typeof value === 'string' && value.startsWith('0x')) {
    return BigInt(value).toString();
  }

  return String(value);
}

async function main() {
  const buildDir = path.join(__dirname, '../build');
  const merkleInputsPath = path.join(buildDir, 'merkle_inputs.json');

  if (!fs.existsSync(merkleInputsPath)) {
    throw new Error('Missing zk/build/merkle_inputs.json. Run `npm run generate-inputs` first.');
  }

  const merkleInputs = JSON.parse(fs.readFileSync(merkleInputsPath, 'utf8'));
  const [reviewerAddress] = Object.keys(merkleInputs.reviewers);
  const reviewer = merkleInputs.reviewers[reviewerAddress];
  const nullifier = await poseidonHash([reviewerAddress, DEMO_PAPER_ID]);

  const input = {
    merkle_root: toFieldString(merkleInputs.merkleRoot),
    nullifier: toFieldString(nullifier),
    address_leaf: toFieldString(reviewer.addressLeaf),
    path: reviewer.path.map(toFieldString),
    side: reviewer.side.map(toFieldString),
  };

  fs.writeFileSync(path.join(buildDir, 'input.json'), JSON.stringify(input, null, 2));

  const wasmPath = path.join(buildDir, 'reviewer_auth_js', 'reviewer_auth.wasm');
  const zkeyPath = path.join(buildDir, 'reviewer_auth_final.zkey');
  const vkeyPath = path.join(buildDir, 'verification_key.json');

  const { proof, publicSignals } = await snarkjs.groth16.fullProve(input, wasmPath, zkeyPath);
  fs.writeFileSync(path.join(buildDir, 'proof.json'), JSON.stringify(proof, null, 2));
  fs.writeFileSync(path.join(buildDir, 'public.json'), JSON.stringify(publicSignals, null, 2));

  const vkey = JSON.parse(fs.readFileSync(vkeyPath, 'utf8'));
  const verified = await snarkjs.groth16.verify(vkey, publicSignals, proof);

  console.log('Public signals:', publicSignals);
  console.log('Verified:', verified);

  if (!verified) {
    throw new Error('Proof verification failed.');
  }

  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
