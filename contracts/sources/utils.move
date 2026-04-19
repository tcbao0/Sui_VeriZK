// ============================================
// DeSciHub — Events & Utilities
// ============================================
// Events are emitted to the blockchain for frontend indexing.

module desci_hub::utils {

    use std::string::String;
    use sui::event;

    // ============================================
    // Events
    // ============================================

    /// Emitted when a reviewer casts a vote (anonymous).
    /// voter is always @0x0 to hide reviewer identity.
    public struct ReviewEvent has drop, copy {
        paper_id: sui::object::ID,
        voter: address,       // Always @0x0 — anonymous
        vote: bool,           // true = approve, false = reject
        comment: String,
        timestamp_ms: u64,
    }

    /// Emitted when a paper is created.
    public struct PaperCreatedEvent has drop, copy {
        paper_id: sui::object::ID,
        author: address,
        title: String,
        blob_id: String,
        merkle_root: vector<u8>,
        deadline_ms: u64,
        timestamp_ms: u64,
    }

    /// Emitted when a paper is finalized.
    public struct FinalizedEvent has drop, copy {
        paper_id: sui::object::ID,
        status: u8,           // 0=PENDING, 1=APPROVED, 2=REJECTED
        approve_count: u64,
        reject_count: u64,
        timestamp_ms: u64,
    }

    // ============================================
    // Event Emission Functions
    // ============================================

    public(package) fun emit_review(
        paper_id: sui::object::ID,
        vote: bool,
        comment: String,
        timestamp_ms: u64,
    ) {
        event::emit(ReviewEvent {
            paper_id,
            voter: @0x0,
            vote,
            comment,
            timestamp_ms,
        });
    }

    public(package) fun emit_paper_created(
        paper_id: sui::object::ID,
        author: address,
        title: &String,
        blob_id: &String,
        merkle_root: vector<u8>,
        deadline_ms: u64,
        timestamp_ms: u64,
    ) {
        event::emit(PaperCreatedEvent {
            paper_id,
            author,
            title: *title,
            blob_id: *blob_id,
            merkle_root,
            deadline_ms,
            timestamp_ms,
        });
    }

    public(package) fun emit_finalized(
        paper_id: sui::object::ID,
        status: u8,
        approve_count: u64,
        reject_count: u64,
        timestamp_ms: u64,
    ) {
        event::emit(FinalizedEvent {
            paper_id,
            status,
            approve_count,
            reject_count,
            timestamp_ms,
        });
    }

    // ============================================
    // Nullifier Utilities
    // ============================================

    /// Check if a nullifier already exists in a vector.
    public fun nullifier_exists(nullifiers: &vector<address>, nullifier: &address): bool {
        vector::contains(nullifiers, nullifier)
    }

}
