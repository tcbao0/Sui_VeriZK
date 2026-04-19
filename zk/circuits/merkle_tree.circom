include "circomlib/circuits/poseidon.circom";

/**
 * merkle_tree.circom
 *
 * Merkle tree helper circuit for building and verifying Merkle trees.
 * Used to generate proofs offline for the reviewer_auth circuit.
 */

template HashLeftRight() {
    signal input left;
    signal input right;
    signal output out;

    component hasher = Poseidon(2);
    hasher.inputs[0] <== left;
    hasher.inputs[1] <== right;
    out <== hasher.out;
}

template PoseidonMerkle(LEAF_COUNT) {
    signal input leaves[LEAF_COUNT];
    signal output root;

    signal level0[8];
    signal level1[4];
    signal level2[2];
    component level1Hashers[4];
    component level2Hashers[2];

    for (var i = 0; i < 8; i++) {
        if (i < LEAF_COUNT) {
            level0[i] <== leaves[i];
        } else {
            level0[i] <== leaves[LEAF_COUNT - 1];
        }
    }

    for (var j = 0; j < 4; j++) {
        level1Hashers[j] = HashLeftRight();
        level1Hashers[j].left <== level0[j * 2];
        level1Hashers[j].right <== level0[j * 2 + 1];
        level1[j] <== level1Hashers[j].out;
    }

    for (var k = 0; k < 2; k++) {
        level2Hashers[k] = HashLeftRight();
        level2Hashers[k].left <== level1[k * 2];
        level2Hashers[k].right <== level1[k * 2 + 1];
        level2[k] <== level2Hashers[k].out;
    }

    component h3 = HashLeftRight();
    h3.left <== level2[0];
    h3.right <== level2[1];
    root <== h3.out;
}

template MerkleProofVerifier(TREE_DEPTH) {
    signal input leaf;
    signal input root;
    signal input path[TREE_DEPTH];
    signal input side[TREE_DEPTH];

    signal current[TREE_DEPTH + 1];
    signal swap_delta[TREE_DEPTH];
    component hashers[TREE_DEPTH];
    current[0] <== leaf;

    for (var i = 0; i < TREE_DEPTH; i++) {
        hashers[i] = HashLeftRight();
        swap_delta[i] <== side[i] * (path[i] - current[i]);
        hashers[i].left <== current[i] + swap_delta[i];
        hashers[i].right <== path[i] - swap_delta[i];
        current[i + 1] <== hashers[i].out;
    }

    root === current[TREE_DEPTH];
}

template Main(TREE_DEPTH) {
    signal input merkle_root;
    signal input address_leaf;
    signal input path[TREE_DEPTH];
    signal input side[TREE_DEPTH];

    component verifier = MerkleProofVerifier(TREE_DEPTH);
    verifier.leaf <== address_leaf;
    verifier.root <== merkle_root;
    for (var i = 0; i < TREE_DEPTH; i++) {
        verifier.path[i] <== path[i];
        verifier.side[i] <== side[i];
    }
}

component main {public [merkle_root]} = Main(20);
