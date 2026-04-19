const { buildPoseidon } = require('circomlibjs');

const TREE_DEPTH = 20;
const PAD_LEAF = '0x' + '00'.repeat(32);

let poseidonInstance = null;

async function getPoseidon() {
  if (!poseidonInstance) {
    poseidonInstance = await buildPoseidon();
  }
  return poseidonInstance;
}

function normalizeHex(input) {
  const value = input.startsWith('0x') ? input.slice(2) : input;
  return value.length % 2 === 0 ? value : `0${value}`;
}

function toBigInt(input) {
  if (typeof input === 'bigint') return input;
  if (typeof input === 'number') return BigInt(input);
  if (typeof input === 'string') {
    if (input.startsWith('0x') || /^[a-fA-F0-9]+$/.test(input)) {
      return BigInt(`0x${normalizeHex(input)}`);
    }
    return BigInt(input);
  }
  throw new Error(`Unsupported input type: ${typeof input}`);
}

function toHex(value) {
  return `0x${value.toString(16).padStart(64, '0')}`;
}

async function poseidonHash(inputs) {
  const poseidon = await getPoseidon();
  const hash = poseidon(inputs.map(toBigInt));
  return toHex(BigInt(poseidon.F.toString(hash)));
}

async function hashAddress(address) {
  return poseidonHash([address.toLowerCase()]);
}

async function buildDefaultNodes() {
  const defaults = [PAD_LEAF];
  for (let level = 1; level <= TREE_DEPTH; level += 1) {
    defaults.push(await poseidonHash([defaults[level - 1], defaults[level - 1]]));
  }
  return defaults;
}

async function buildMerkleTree(addresses) {
  const sorted = [...addresses].sort((a, b) => a.localeCompare(b));
  const defaults = await buildDefaultNodes();
  const leaves = [];
  for (const address of sorted) {
    leaves.push(await hashAddress(address));
  }

  const levels = [leaves];
  for (let level = 0; level < TREE_DEPTH; level += 1) {
    const current = levels[level];
    const next = [];
    const pairCount = Math.max(1, Math.ceil(current.length / 2));

    for (let i = 0; i < pairCount; i += 1) {
      const left = current[i * 2] ?? defaults[level];
      const right = current[i * 2 + 1] ?? defaults[level];
      next.push(await poseidonHash([left, right]));
    }
    levels.push(next);
  }

  const root = levels[TREE_DEPTH][0] ?? defaults[TREE_DEPTH];
  const proofs = new Map();

  sorted.forEach((address, originalIndex) => {
    let nodeIndex = originalIndex;
    const path = [];
    const side = [];

    for (let level = 0; level < levels.length - 1; level += 1) {
      const current = levels[level];
      const isRightNode = nodeIndex % 2 === 1;
      const siblingIndex = isRightNode ? nodeIndex - 1 : nodeIndex + 1;
      const sibling = current[siblingIndex] ?? defaults[level];

      path.push(sibling);
      side.push(isRightNode ? 1 : 0);
      nodeIndex = Math.floor(nodeIndex / 2);
    }

    proofs.set(address, {
      addressLeaf: leaves[originalIndex],
      path,
      side,
    });
  });

  return { root, proofs, sortedAddresses: sorted };
}

module.exports = {
  TREE_DEPTH,
  buildMerkleTree,
  hashAddress,
  poseidonHash,
};
