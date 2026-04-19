const fs = require('fs');
const path = require('path');

function reverseHexBytes(hex) {
  const bigint = hex.startsWith('0x') ? BigInt(hex) : BigInt(hex);
  const bytes = Array(32).fill(0);
  let remaining = bigint;

  for (let i = 31; i >= 0 && remaining > 0n; i -= 1) {
    bytes[i] = Number(remaining & 0xffn);
    remaining >>= 8n;
  }

  return [...bytes].reverse();
}

async function main() {
  const proofPath = path.join(__dirname, '../build/proof.json');
  const publicPath = path.join(__dirname, '../build/public.json');

  const proof = JSON.parse(fs.readFileSync(proofPath, 'utf8'));
  const publicSignals = JSON.parse(fs.readFileSync(publicPath, 'utf8'));

  const proofBytes = [
    ...reverseHexBytes(proof.pi_a[0]),
    ...reverseHexBytes(proof.pi_a[1]),
    ...reverseHexBytes(proof.pi_b[0][0]),
    ...reverseHexBytes(proof.pi_b[0][1]),
    ...reverseHexBytes(proof.pi_b[1][0]),
    ...reverseHexBytes(proof.pi_b[1][1]),
    ...reverseHexBytes(proof.pi_c[0]),
    ...reverseHexBytes(proof.pi_c[1]),
  ];

  const calldata = {
    proof: `0x${Buffer.from(proofBytes).toString('hex')}`,
    publicInputs: publicSignals,
  };

  fs.writeFileSync(
    path.join(__dirname, '../build/calldata.json'),
    JSON.stringify(calldata, null, 2)
  );

  console.log(JSON.stringify(calldata, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
