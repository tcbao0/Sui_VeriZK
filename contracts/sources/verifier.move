// ============================================
// DeSciHub — ZK Groth16 Verification
// ============================================
// Wrapper around Sui's native groth16 module.

module desci_hub::verifier {

    use sui::groth16;

    // ============================================
    // VerifierConfig — stored verification key
    // ============================================
    public struct VerifierConfig has key {
        id: sui::object::UID,
        vk: vector<u8>,
        merkle_root: vector<u8>, // Merkle root of reviewer committee
    }

    /// Create a new VerifierConfig. Called once during deployment.
    public fun create_verifier_config(
        vk: vector<u8>,
        merkle_root: vector<u8>,
        ctx: &mut sui::tx_context::TxContext
    ) {
        let config = VerifierConfig {
            id: object::new(ctx),
            vk,
            merkle_root,
        };
        transfer::share_object(config);
    }

    // ============================================
    // ZK Proof Verification
    // ============================================

    /// Verify a Groth16 proof on-chain.
    ///
    /// @param config - The VerifierConfig shared object
    /// @param proof_bytes - Serialized Groth16 proof (a, b, c)
    /// @param public_inputs - Public inputs: [merkle_root, nullifier]
    /// @returns true if proof is valid
    public fun verify_proof(
        config: &VerifierConfig,
        proof_bytes: vector<u8>,
        public_inputs: vector<vector<u8>>,
    ): bool {
        if (vector::length(&public_inputs) < 2) {
            return false
        };
        let merkle_root_input = vector::borrow(&public_inputs, 0);
        if (*merkle_root_input != config.merkle_root) {
            return false
        };

        let curve = groth16::bn254();
        let prepared_vk = groth16::prepare_verifying_key(&curve, &config.vk);
        let proof = groth16::proof_points_from_bytes(proof_bytes);
        let flat_inputs = flatten_public_inputs_little_endian(public_inputs);
        let public_proof_inputs = groth16::public_proof_inputs_from_bytes(flat_inputs);

        groth16::verify_groth16_proof(&curve, &prepared_vk, &public_proof_inputs, &proof)
    }

    // ============================================
    // Utility
    // ============================================

    /// Pack proof elements into bytes for efficient storage.
    public fun pack_proof(
        a: vector<u8>,
        b: vector<u8>,
        c: vector<u8>,
    ): vector<u8> {
        let mut result = a;
        vector::append(&mut result, b);
        vector::append(&mut result, c);
        result
    }

    fun flatten_public_inputs_little_endian(public_inputs: vector<vector<u8>>): vector<u8> {
        let mut result = vector[];
        let mut i = 0;
        let len = vector::length(&public_inputs);
        while (i < len) {
            let chunk = vector::borrow(&public_inputs, i);
            let le_chunk = reverse_bytes(*chunk);
            vector::append(&mut result, le_chunk);
            i = i + 1;
        };
        result
    }

    fun reverse_bytes(bytes: vector<u8>): vector<u8> {
        let mut reversed = vector[];
        let len = vector::length(&bytes);
        let mut i = len;
        while (i > 0) {
            i = i - 1;
            vector::push_back(&mut reversed, *vector::borrow(&bytes, i));
        };
        reversed
    }

}
