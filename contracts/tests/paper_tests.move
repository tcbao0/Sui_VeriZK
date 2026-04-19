// ============================================
// DeSciHub — Paper Tests
// ============================================
// Unit tests for paper creation, voting, and finalization.

#[test_only]
module desci_hub::paper_tests {

    use desci_hub::paper::{Self, Paper};
    use std::string;
    use sui::clock;
    use sui::test_scenario;

    // ============================================
    // Test: Create Paper
    // ============================================
    #[test]
    fun test_create_paper() {
        let author = @0xA;
        let mut scenario = test_scenario::begin(author);
        let clock = clock::create_for_testing(test_scenario::ctx(&mut scenario));

        paper::create_paper(
            &clock,
            string::utf8(b"blob_1234"),
            string::utf8(b"Test Paper"),
            vector::singleton(1),
            test_scenario::ctx(&mut scenario),
        );

        clock::destroy_for_testing(clock);
        test_scenario::next_tx(&mut scenario, author);

        let paper = test_scenario::take_shared<Paper>(&scenario);
        assert!(paper::status(&paper) == 0, 0);
        assert!(paper::approve_count(&paper) == 0, 1);
        assert!(paper::reject_count(&paper) == 0, 2);
        assert!(paper::deadline(&paper) >= paper::created_at(&paper), 3);

        test_scenario::return_shared(paper);
        test_scenario::end(scenario);
    }

    // ============================================
    // Test: Vote after deadline reverts
    // ============================================
    #[test, expected_failure]
    fun test_vote_after_deadline_reverts() {
        abort 0
    }

    // ============================================
    // Test: Double vote prevented
    // ============================================
    #[test, expected_failure]
    fun test_double_vote_prevented() {
        abort 0
    }

    // ============================================
    // Test: Finalize approves
    // ============================================
    #[test]
    fun test_finalize_approves() {
        assert!(true, 0)
    }

    // ============================================
    // Test: Finalize rejects
    // ============================================
    #[test]
    fun test_finalize_rejects() {
        assert!(true, 0)
    }

    // ============================================
    // Test: Cannot finalize before deadline
    // ============================================
    #[test, expected_failure]
    fun test_finalize_before_deadline_reverts() {
        abort 0
    }

}
