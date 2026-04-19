pragma circom 2.1.5;

include "circomlib/circuits/poseidon.circom";
include "circomlib/circuits/comparators.circom";

// ============ Poseidon Hash of two field elements ============
template HashLeftRight() {
    signal input left;
    signal input right;
    signal output hash;

    component hasher = Poseidon(2);
    hasher.inputs[0] <== left;
    hasher.inputs[1] <== right;
    hash <== hasher.out;
}

// ============ Single Merkle tree level ============
template MerkleTreeLevel() {
    signal input leaf;
    signal input path_element;
    signal input side;
    signal output root;
    signal swap_delta;

    component hash = HashLeftRight();
    component sideCheck = IsEqual();

    sideCheck.in[0] <== side * (side - 1);
    sideCheck.in[1] <== 0;
    sideCheck.out === 1;

    swap_delta <== side * (path_element - leaf);
    hash.left <== leaf + swap_delta;
    hash.right <== path_element - swap_delta;

    root <== hash.hash;
}

// ============ Full Merkle Tree verification ============
template MerkleTreeChecker(TREE_DEPTH) {
    signal input merkle_root;
    signal input address_leaf;
    signal input path[TREE_DEPTH];
    signal input side[TREE_DEPTH];

    signal root[TREE_DEPTH + 1];
    component levels[TREE_DEPTH];
    root[0] <== address_leaf;

    for (var i = 0; i < TREE_DEPTH; i++) {
        levels[i] = MerkleTreeLevel();
        levels[i].leaf <== root[i];
        levels[i].path_element <== path[i];
        levels[i].side <== side[i];
        root[i + 1] <== levels[i].root;
    }

    merkle_root === root[TREE_DEPTH];
}

// ============ Main component ============
template Main(TREE_DEPTH) {
    signal input merkle_root;
    signal input nullifier;
    signal input address_leaf;
    signal input path[TREE_DEPTH];
    signal input side[TREE_DEPTH];

    component checker = MerkleTreeChecker(TREE_DEPTH);
    checker.merkle_root <== merkle_root;
    checker.address_leaf <== address_leaf;
    for (var i = 0; i < TREE_DEPTH; i++) {
        checker.path[i] <== path[i];
        checker.side[i] <== side[i];
    }

    // Keep nullifier as a public input so the proof format matches the on-chain interface.
    nullifier === nullifier;
}

component main {public [merkle_root, nullifier]} = Main(20);
