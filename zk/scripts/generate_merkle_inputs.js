const fs = require('fs');
const path = require('path');
const { buildMerkleTree, TREE_DEPTH } = require('./merkle_helpers');

const DEFAULT_REVIEWER_ADDRESSES = [
  '0x227fc3e374d99cef56185046cbddfa258159f960012cfedef26801e63d9a1df6',
  '0x3cde8e2ba03e68beb6790364f2cef0414178dae2a1356fdfa48f44776247a273',
  '0x5f3b1a29f32f8da85a4056a1e0fdc6e087d20d7088134dc74a74514fe9392e48',
  '0x00cdd6ca452c89076fc97f2ed97f076b120fb7424b1d02694ce4c2905b4f11ca',
  '0x7812d94028daae9cca2aefde36f86d0477e6e4398ca7cf6d3e0cf085a6c49d79',
];

function loadReviewerAddresses() {
  try {
    const envPath = path.join(__dirname, '../../.env');
    const envContent = fs.readFileSync(envPath, 'utf-8');
    const reviewers = envContent
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.startsWith('NEXT_PUBLIC_REVIEWER_'))
      .map((line) => line.split('=')[1]?.trim())
      .filter(Boolean);

    if (reviewers.length > 0) {
      return reviewers;
    }
  } catch {
    // Fall back to defaults when .env is unavailable.
  }

  return [...DEFAULT_REVIEWER_ADDRESSES];
}

async function main() {
  const reviewerAddresses = loadReviewerAddresses();
  const { root, proofs } = await buildMerkleTree(reviewerAddresses);

  console.log('Merkle Root:', root);
  console.log('\nProofs for each reviewer:');

  const output = {
    merkleRoot: root,
    depth: TREE_DEPTH,
    reviewers: {},
  };

  for (const addr of reviewerAddresses) {
    const proof = proofs.get(addr);
    output.reviewers[addr] = {
      addressLeaf: proof.addressLeaf,
      path: proof.path,
      side: proof.side,
    };
    console.log(`\n${addr}:`);
    console.log(JSON.stringify(output.reviewers[addr], null, 2));
  }

  const buildDir = path.join(__dirname, '../build');
  fs.mkdirSync(buildDir, { recursive: true });
  fs.writeFileSync(
    path.join(buildDir, 'merkle_inputs.json'),
    JSON.stringify(output, null, 2)
  );
  console.log('\nSaved to build/merkle_inputs.json');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
