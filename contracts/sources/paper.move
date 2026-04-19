// ============================================
// DeSciHub — Paper Management & Voting
// ============================================
// Core logic: create paper, cast anonymous vote, finalize.

module desci_hub::paper {

    use std::ascii;
    use std::string;
    use std::string::String;
    use sui::clock::Clock;
    use sui::vec_set;
    use desci_hub::utils::{emit_review, emit_paper_created, emit_finalized};
    use desci_hub::verifier;
    use desci_hub::desci_hub;

    // ============================================
    // Error codes (local)
    // ============================================
    const E_PAPER_ALREADY_FINALIZED: u64 = 100;
    const E_PAPER_NOT_PENDING: u64 = 101;
    const E_BLANK_TITLE: u64 = 102;

    // ============================================
    // Paper Status
    // ============================================
    const STATUS_PENDING: u8 = 0;
    const STATUS_APPROVED: u8 = 1;
    const STATUS_REJECTED: u8 = 2;

    // ============================================
    // Paper Object
    // ============================================
    /// Main paper object. Stored as a shared object so anyone can vote.
    public struct Paper has key, store {
        id: sui::object::UID,
        author: address,
        blob_id: String,
        title: String,
        status: u8,
        approve_count: u64,
        reject_count: u64,
        nullifiers: sui::vec_set::VecSet<address>,
        created_at: u64,
        deadline: u64,
        merkle_root: vector<u8>,
    }

    // ============================================
    // Entry Functions
    // ============================================

    /// Create a new paper. Called by author.
    /// Initializes with PENDING status and 5-minute voting window.
    public fun create_paper(
        clock: &Clock,
        blob_id: String,
        title: String,
        merkle_root: vector<u8>,
        ctx: &mut sui::tx_context::TxContext
    ) {
        // Validate inputs
        assert!(string::length(&title) > 0, E_BLANK_TITLE);
        assert!(
            string::length(&blob_id) >= desci_hub::min_blob_id_length(),
            desci_hub::e_invalid_blob_id()
        );

        let now = clock.timestamp_ms();
        let deadline = now + desci_hub::voting_deadline_ms();

        let paper = Paper {
            id: object::new(ctx),
            author: tx_context::sender(ctx),
            blob_id,
            title,
            status: STATUS_PENDING,
            approve_count: 0,
            reject_count: 0,
            nullifiers: vec_set::empty(),
            created_at: now,
            deadline,
            merkle_root,
        };

        let paper_id = object::id(&paper);
        emit_paper_created(
            paper_id,
            tx_context::sender(ctx),
            &paper.title,
            &paper.blob_id,
            paper.merkle_root,
            deadline,
            now,
        );

        transfer::share_object(paper);
    }

    /// Cast an anonymous vote. Called by Relayer on behalf of reviewer.
    ///
    /// Security:
    /// - Deadline is enforced by Clock
    /// - Double-vote prevented by nullifier VecSet
    /// - Identity verified by on-chain ZK Groth16 verification
    public fun cast_vote(
        paper: &mut Paper,
        clock: &Clock,
        proof_bytes: vector<u8>,
        public_inputs: vector<vector<u8>>,
        nullifier: address,
        vote: bool,
        comment: String,
        verifier_config: &verifier::VerifierConfig,
        _ctx: &mut sui::tx_context::TxContext
    ) {
        // 1. Deadline check
        let now = clock.timestamp_ms();
        assert!(now <= paper.deadline, desci_hub::e_voting_closed());

        // 2. Status check
        assert!(paper.status == STATUS_PENDING, E_PAPER_NOT_PENDING);

        // 3. Nullifier check (double-vote prevention)
        assert!(
            !vec_set::contains(&paper.nullifiers, &nullifier),
            desci_hub::e_already_voted()
        );
        assert!(
            string::length(&comment) <= desci_hub::max_comment_length(),
            desci_hub::e_comment_too_long()
        );

        // 4. ZK Proof verification
        let proof_valid = verifier::verify_proof(verifier_config, proof_bytes, public_inputs);
        assert!(proof_valid, desci_hub::e_invalid_zk_proof());

        // 5. Record vote
        vec_set::insert(&mut paper.nullifiers, nullifier);

        if (vote) {
            paper.approve_count = paper.approve_count + 1;
        } else {
            paper.reject_count = paper.reject_count + 1;
        };

        // 6. Emit ReviewEvent (comment stored on-chain cheaply)
        emit_review(object::id(paper), vote, comment, now);
    }

    /// Finalize a paper after the voting deadline.
    /// Anyone can call this function (permissionless).
    public fun finalize_paper(
        paper: &mut Paper,
        clock: &Clock,
        _ctx: &mut sui::tx_context::TxContext
    ) {
        let now = clock.timestamp_ms();

        // Must be past deadline
        assert!(now > paper.deadline, desci_hub::e_voting_closed());

        // Must not already be finalized
        assert!(paper.status == STATUS_PENDING, E_PAPER_ALREADY_FINALIZED);

        // Count votes: if approve >= threshold → APPROVED
        if (paper.approve_count >= desci_hub::approval_threshold()) {
            paper.status = STATUS_APPROVED;
        } else {
            paper.status = STATUS_REJECTED;
        };

        emit_finalized(
            object::id(paper),
            paper.status,
            paper.approve_count,
            paper.reject_count,
            now,
        );
    }

    // ============================================
    // View Functions
    // ============================================

    public fun is_voting_open(paper: &Paper, clock: &Clock): bool {
        paper.status == STATUS_PENDING && clock.timestamp_ms() <= paper.deadline
    }

    public fun status_label(paper: &Paper): String {
        if (paper.status == STATUS_APPROVED) {
            string::from_ascii(ascii::string(b"APPROVED"))
        } else if (paper.status == STATUS_REJECTED) {
            string::from_ascii(ascii::string(b"REJECTED"))
        } else {
            string::from_ascii(ascii::string(b"PENDING"))
        }
    }

    public fun status(paper: &Paper): u8 { paper.status }
    public fun approve_count(paper: &Paper): u64 { paper.approve_count }
    public fun reject_count(paper: &Paper): u64 { paper.reject_count }
    public fun deadline(paper: &Paper): u64 { paper.deadline }
    public fun author(paper: &Paper): address { paper.author }
    public fun created_at(paper: &Paper): u64 { paper.created_at }

}
