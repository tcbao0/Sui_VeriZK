'use client';

import type { Paper } from '@/types';
import { useWallet } from '@/hooks/useWallet';
import { useState, useCallback, useEffect } from 'react';
import { generateProof } from '@/lib/zk';
import {
  getCommitteeMerkleRoot,
  getMerkleProofAsync,
  isCommitteeReviewer,
} from '@/lib/merkle';
import { poseidonHashAsync } from '@/lib/poseidon';
import { Send, Loader } from 'lucide-react';

interface Props {
  paper: Paper;
}

export function VotePanel({ paper }: Props) {
  const { address, connected } = useWallet();
  const isVotingClosed = Date.now() > paper.deadline;
  const [vote, setVote] = useState<'approve' | 'reject' | null>(null);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txDigest, setTxDigest] = useState<string | null>(null);
  const [checkingCommittee, setCheckingCommittee] = useState(false);
  const [isReviewer, setIsReviewer] = useState(false);
  const [committeeRoot, setCommitteeRoot] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function checkCommittee() {
      if (!connected || !address) {
        setIsReviewer(false);
        setCommitteeRoot(null);
        return;
      }

      setCheckingCommittee(true);
      try {
        const [reviewerStatus, merkleRoot] = await Promise.all([
          isCommitteeReviewer(address),
          getCommitteeMerkleRoot(),
        ]);

        if (!cancelled) {
          setIsReviewer(reviewerStatus);
          setCommitteeRoot(merkleRoot);
        }
      } catch (committeeError) {
        if (!cancelled) {
          setError(
            committeeError instanceof Error
              ? committeeError.message
              : 'Unable to load reviewer committee.'
          );
          setIsReviewer(false);
          setCommitteeRoot(null);
        }
      } finally {
        if (!cancelled) {
          setCheckingCommittee(false);
        }
      }
    }

    void checkCommittee();
    return () => {
      cancelled = true;
    };
  }, [connected, address]);

  const handleSubmit = useCallback(async () => {
    if (!vote || !connected || !address) return;
    if (isVotingClosed) {
      setError('Voting has already closed for this paper.');
      return;
    }
    setLoading(true);
    setError(null);
    setTxDigest(null);

    try {
      // Get Merkle proof for this reviewer
      const merkleProof = await getMerkleProofAsync(address);
      if (!merkleProof) {
        throw new Error('Your address is not in the reviewer committee.');
      }

      // Compute nullifier
      const nullifier = await poseidonHashAsync([address, paper.id]);

      // Generate ZK proof in browser
      const zkProof = await generateProof(
        merkleProof,
        nullifier,
        committeeRoot ?? undefined
      );

      // Submit to relayer
      const relayerUrl =
        process.env.NEXT_PUBLIC_RELAYER_URL ?? 'http://localhost:3001';

      const response = await fetch(`${relayerUrl}/api/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paper_id: paper.id,
          zk_proof: zkProof,
          nullifier,
          vote: vote === 'approve',
          comment,
        }),
      });

      const result = (await response.json()) as {
        success: boolean;
        errorMessage?: string;
        message?: string;
        details?: Array<{ path: string; message: string }>;
        txDigest?: string;
      };

      if (!result.success) {
        const detailMessage = result.details?.length
          ? result.details.map((detail) => `${detail.path}: ${detail.message}`).join('; ')
          : null;
        throw new Error(
          result.errorMessage ?? result.message ?? detailMessage ?? 'Vote submission failed.'
        );
      }

      setTxDigest(result.txDigest ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  }, [vote, connected, address, paper.id, comment, committeeRoot, isVotingClosed]);

  if (!connected) {
    return (
      <div className="rounded-2xl border border-white/5 bg-surface p-6 text-center shadow-sm">
        <p className="text-slate-400 font-medium">Connect your wallet to vote.</p>
      </div>
    );
  }

  if (checkingCommittee) {
    return (
      <div className="rounded-2xl border border-white/5 bg-surface p-6 text-center shadow-sm">
        <p className="text-slate-400 font-medium">Checking reviewer committee...</p>
      </div>
    );
  }

  if (!isReviewer) {
    return (
      <div className="rounded-2xl border border-[#F59E0B]/30 bg-[#F59E0B]/5 p-6 shadow-sm">
        <p className="text-center text-[#FBBF24] text-sm font-medium">
          Your wallet address is not in the reviewer committee.
          <br />
          Only pre-authorized reviewers can vote.
        </p>
      </div>
    );
  }

  if (isVotingClosed) {
    return (
      <div className="rounded-2xl border border-[#EF4444]/30 bg-[#EF4444]/5 p-6 shadow-sm">
        <p className="text-center text-[#F87171] text-sm font-medium">
          Voting is closed for this paper.
          <br />
          The deadline has already passed.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-white/5 bg-surface p-8 shadow-[inset_0_0_30px_rgba(40,180,249,0.03)] relative overflow-hidden group">
      <h3 className="text-2xl font-bold text-slate-100 mb-4 font-space">Cast Your Vote</h3>
      <p className="text-base font-medium text-slate-400 mb-8">
        Your vote will be verified using a Zero-Knowledge Proof.
        Your identity remains completely anonymous.
      </p>

      {/* Vote buttons */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <button
          onClick={() => setVote('approve')}
          className={`rounded-xl border p-4 text-center transition-all font-bold ${
            vote === 'approve'
              ? 'border-[#10B981]/50 bg-[#10B981]/10 text-[#34D399] shadow-[0_0_15px_rgba(16,185,129,0.2)]'
              : 'border-white/5 bg-bgDark text-slate-400 hover:border-[#10B981]/30 hover:bg-[#10B981]/5'
          }`}
        >
          <span className="text-2xl mb-2 block opacity-80">👍</span>
          Approve
        </button>
        <button
          onClick={() => setVote('reject')}
          className={`rounded-xl border p-4 text-center transition-all font-bold ${
            vote === 'reject'
              ? 'border-[#EF4444]/50 bg-[#EF4444]/10 text-[#F87171] shadow-[0_0_15px_rgba(239,68,68,0.2)]'
              : 'border-white/5 bg-bgDark text-slate-400 hover:border-[#EF4444]/30 hover:bg-[#EF4444]/5'
          }`}
        >
          <span className="text-2xl mb-2 block opacity-80">👎</span>
          Reject
        </button>
      </div>

      {/* Comment */}
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value.slice(0, 500))}
        placeholder="Add a review comment (optional, max 500 chars)..."
        className="w-full rounded-2xl border border-white/10 bg-bgDark px-5 py-4 text-slate-200 placeholder-slate-600 focus:border-primary focus:glow-border focus:outline-none transition-all resize-none font-medium text-base"
        rows={4}
      />
      <p className="text-sm font-bold text-slate-500 mt-2 text-right">{comment.length}/500</p>

      {/* Error */}
      {error && (
        <div className="mt-4 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/5 p-3 shadow-sm">
          <p className="text-[#F87171] text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Success */}
      {txDigest && (
        <div className="mt-4 rounded-xl border border-[#10B981]/30 bg-[#10B981]/5 p-3 shadow-sm">
          <p className="text-[#34D399] text-sm font-medium">
            Vote submitted! Tx: {txDigest.slice(0, 10)}...
          </p>
        </div>
      )}

      {/* Submit */}
      <button
        onClick={handleSubmit}
        disabled={!vote || loading}
        className="mt-8 w-full flex items-center justify-center gap-3 rounded-2xl bg-cta/10 border border-cta/50 px-6 py-5 text-lg font-bold text-cta transition-all hover:bg-cta hover:text-white hover:glow-border disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? (
          <>
            <Loader size={20} className="animate-spin" />
            Generating ZK Proof &amp; Submitting...
          </>
        ) : (
          <>
            <Send size={20} className="stroke-[2]" />
            Submit Anonymous Vote
          </>
        )}
      </button>

      {/* ZK explanation */}
      <div className="mt-6 rounded-xl border border-white/5 bg-bgDark p-4">
        <p className="text-xs font-medium text-slate-400 leading-relaxed">
          <span className="text-base mr-1">🔐</span> The system generates a <strong className="text-primary glow-text">Groth16 Zero-Knowledge Proof</strong>{' '}
          in your browser. This proves you are a legitimate reviewer without
          revealing your identity.
        </p>
      </div>
    </div>
  );
}
