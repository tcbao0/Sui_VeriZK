// ============================================
// DeSciHub — Package Entry Module
// ============================================
// Zero-Knowledge Anonymous Peer Review System on Sui Blockchain
//
// Package: desci_hub
//
// Modules:
//   - desci_hub: Package constants & friend declarations
//   - paper: Paper object management & voting logic
//   - verifier: ZK Groth16 proof verification
//   - utils: Events, nullifier helpers

module desci_hub::desci_hub {

    // ============================================
    // Package dependencies (friend modules)
    // ============================================
    const APPROVAL_THRESHOLD: u64 = 3;
    const REVIEWER_COUNT: u64 = 5;
    const VOTING_DEADLINE_MS: u64 = 5 * 60 * 1000;
    const MAX_COMMENT_LENGTH: u64 = 500;
    const MIN_BLOB_ID_LENGTH: u64 = 8;

    const E_NOT_AUTHOR: u64 = 0;
    const E_VOTING_CLOSED: u64 = 1;
    const E_ALREADY_VOTED: u64 = 2;
    const E_INVALID_ZK_PROOF: u64 = 3;
    const E_NOT_FINALIZED: u64 = 4;
    const E_ALREADY_FINALIZED: u64 = 5;
    const E_NO_REVIEWERS: u64 = 6;
    const E_COMMENT_TOO_LONG: u64 = 7;
    const E_INVALID_BLOB_ID: u64 = 8;

    public(package) fun approval_threshold(): u64 { APPROVAL_THRESHOLD }
    public(package) fun reviewer_count(): u64 { REVIEWER_COUNT }
    public(package) fun voting_deadline_ms(): u64 { VOTING_DEADLINE_MS }
    public(package) fun max_comment_length(): u64 { MAX_COMMENT_LENGTH }
    public(package) fun min_blob_id_length(): u64 { MIN_BLOB_ID_LENGTH }

    public(package) fun e_not_author(): u64 { E_NOT_AUTHOR }
    public(package) fun e_voting_closed(): u64 { E_VOTING_CLOSED }
    public(package) fun e_already_voted(): u64 { E_ALREADY_VOTED }
    public(package) fun e_invalid_zk_proof(): u64 { E_INVALID_ZK_PROOF }
    public(package) fun e_not_finalized(): u64 { E_NOT_FINALIZED }
    public(package) fun e_already_finalized(): u64 { E_ALREADY_FINALIZED }
    public(package) fun e_no_reviewers(): u64 { E_NO_REVIEWERS }
    public(package) fun e_comment_too_long(): u64 { E_COMMENT_TOO_LONG }
    public(package) fun e_invalid_blob_id(): u64 { E_INVALID_BLOB_ID }

}
