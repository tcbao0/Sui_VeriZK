'use client';

import { useParams, useRouter } from 'next/navigation';
import { usePaper } from '@/hooks/usePaper';
import { useFinalizedEvent } from '@/hooks/useEvents';
import { StatusBadge } from '@/components/StatusBadge';
import { CheckCircle, ArrowLeft, ExternalLink } from 'lucide-react';
import { walrusPdfViewerUrl } from '@/lib/walrus';

/**
 * Finalize page — redirects to paper detail when paper is already finalized.
 * For papers past deadline, this page confirms the finalization result.
 */
export default function FinalizePage() {
  const params = useParams();
  const router = useRouter();
  const paperId = params.id as string;
  const { paper, loading, error } = usePaper(paperId);
  const finalizedEvent = useFinalizedEvent(paperId);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  if (error || !paper) {
    return (
      <div className="rounded-xl border border-red-800 bg-red-950/30 p-6 text-center">
        <p className="text-red-400">{error ?? 'Paper not found'}</p>
        <button
          onClick={() => router.push('/')}
          className="mt-4 text-sm text-slate-400 hover:text-white"
        >
          Back to home
        </button>
      </div>
    );
  }

  // Already finalized — show result inline
  if (paper.status !== 'PENDING') {
    const isApproved = paper.status === 'APPROVED';
    return (
      <div className="max-w-xl mx-auto space-y-6">
        <button
          onClick={() => router.push('/')}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={14} />
          Back to home
        </button>

        <div
          className={`rounded-xl border p-6 ${
            isApproved
              ? 'border-emerald-800 bg-emerald-950/30'
              : 'border-red-800 bg-red-950/30'
          }`}
        >
          <div className="flex items-center gap-3 mb-4">
            <CheckCircle
              size={24}
              className={isApproved ? 'text-emerald-400' : 'text-red-400'}
            />
            <h1
              className={`text-2xl font-bold ${
                isApproved ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              Paper {isApproved ? 'Approved' : 'Rejected'}
            </h1>
          </div>

          <p className="text-white font-medium mb-4">{paper.title}</p>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-slate-400">Approve votes</p>
              <p className="font-mono text-lg text-emerald-400">
                {paper.approveCount}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Reject votes</p>
              <p className="font-mono text-lg text-red-400">
                {paper.rejectCount}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 space-y-3">
          <div className="flex items-center justify-between">
            <StatusBadge status={paper.status} />
            <span className="text-sm text-slate-500">Finalized</span>
          </div>
          <a
            href={walrusPdfViewerUrl(paper.blobId)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-slate-300 hover:text-white transition-colors"
          >
            <ExternalLink size={14} />
            Read Paper
          </a>
        </div>
      </div>
    );
  }

  // Still pending — redirect to paper detail
  return (
    <div className="max-w-xl mx-auto text-center space-y-4">
      <div className="h-8 w-8 animate-spin mx-auto rounded-full border-2 border-amber-500 border-t-transparent" />
      <p className="text-slate-400">
        Voting is still open. Redirecting to paper detail...
      </p>
      <script
        dangerouslySetInnerHTML={{
          __html: `setTimeout(() => window.location.assign('/paper/${paperId}'), 1500)`,
        }}
      />
    </div>
  );
}
