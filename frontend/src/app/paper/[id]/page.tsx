'use client';

import { useParams } from 'next/navigation';
import { usePaper } from '@/hooks/usePaper';
import { useReviewEvents, useFinalizedEvent } from '@/hooks/useEvents';
import { StatusBadge } from '@/components/StatusBadge';
import { VotePanel } from '@/components/VotePanel';
import { CommentFeed } from '@/components/CommentFeed';
import { walrusPdfViewerUrl } from '@/lib/walrus';
import { buildFinalizePaperTransaction } from '@/lib/sui';
import { useWallet } from '@/hooks/useWallet';
import Link from 'next/link';
import { ExternalLink, Clock, Users, CheckCircle } from 'lucide-react';

export default function PaperDetailPage() {
  const params = useParams();
  const paperId = params.id as string;
  const { paper, loading, error } = usePaper(paperId);
  const events = useReviewEvents(paperId);
  const finalizedEvent = useFinalizedEvent(paperId);
  const { signAndExecuteTransaction } = useWallet();

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-2/3 rounded-xl bg-surface border border-white/5" />
        <div className="h-6 w-1/3 rounded-xl bg-surface border border-white/5" />
        <div className="h-64 rounded-2xl border border-white/5 bg-surface" />
      </div>
    );
  }

  if (error || !paper) {
    return (
      <div className="rounded-2xl border border-[#EF4444]/30 bg-[#EF4444]/5 p-6 text-center shadow-sm">
        <p className="text-[#F87171] font-bold">{error ?? 'Paper not found'}</p>
        <Link href="/" className="mt-4 inline-block text-sm font-medium text-slate-400 hover:text-white underline">
          Back to home
        </Link>
      </div>
    );
  }

  const isExpired = Date.now() > paper.deadline;
  const canFinalize = isExpired && paper.status === 'PENDING';
  const pdfViewerUrl = walrusPdfViewerUrl(paper.blobId);

  const timeRemaining = isExpired
    ? 'Voting closed'
    : `${Math.max(0, Math.ceil((paper.deadline - Date.now()) / 1000))}s remaining`;

  const totalVotes = paper.approveCount + paper.rejectCount;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Main content */}
      <div className="lg:col-span-2 space-y-8">
        {/* Paper header */}
        <div className="rounded-3xl border border-white/5 bg-surface p-8 shadow-[inset_0_0_30px_rgba(40,180,249,0.03)]">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold text-slate-100 mb-4 font-space tracking-wide leading-tight">
                {paper.title}
              </h1>
              <p className="text-base font-medium text-slate-400">
                Author: <span className="text-primary bg-primary/10 border border-primary/20 px-3 py-1 rounded-md font-mono ml-2">{paper.author
                  ? `${paper.author.slice(0, 8)}...${paper.author.slice(-6)}`
                  : 'Loading...'}</span>
              </p>
            </div>
            <div className="scale-110 origin-top-right">
              <StatusBadge status={paper.status} />
            </div>
          </div>

          <a
            href={pdfViewerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-xl bg-primary/10 px-6 py-3 text-base font-bold text-primary transition-all hover:bg-primary hover:text-white w-fit border border-primary/30 hover:glow-border mt-2"
          >
            <ExternalLink size={18} strokeWidth={2.5} />
            Open Original PDF
          </a>
        </div>

        <div className="overflow-hidden rounded-3xl border border-white/5 bg-bgDark p-1 shadow-[inset_0_0_30px_rgba(40,180,249,0.03)]">
          <iframe
            src={pdfViewerUrl}
            title={`${paper.title} PDF`}
            className="h-[80vh] w-full rounded-2xl opacity-90"
          />
        </div>
      </div>

      {/* Sidebar */}
      <div className="space-y-8">
        
        {/* 1. Vote Panel (if pending) */}
        {paper.status === 'PENDING' && <VotePanel paper={paper} />}

        {/* 2. Comments */}
        <CommentFeed events={events} />

        {/* 3. Voting stats */}
        <div className="rounded-3xl border border-white/5 bg-surface p-8 shadow-[inset_0_0_30px_rgba(40,180,249,0.03)]">
          <h3 className="text-lg font-bold text-slate-200 mb-6 flex items-center gap-2 font-space">
            <Users size={20} className="text-primary" />
            Voting Results
          </h3>
          <div className="space-y-4 font-medium text-base">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Approve</span>
              <span className="font-bold text-[#34D399] bg-[#10B981]/10 border border-[#10B981]/30 px-3 py-1 rounded-md">{paper.approveCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Reject</span>
              <span className="font-bold text-[#F87171] bg-[#EF4444]/10 border border-[#EF4444]/30 px-3 py-1 rounded-md">{paper.rejectCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Threshold</span>
              <span className="font-bold text-primary bg-primary/10 border border-primary/30 px-3 py-1 rounded-md">3</span>
            </div>
            <div className="h-2 rounded-full bg-bgDark overflow-hidden mt-6 border border-white/5">
              <div
                className="h-full bg-primary glow-border transition-all"
                style={{
                  width: `${Math.min(100, (paper.approveCount / 3) * 100)}%`,
                }}
              />
            </div>
          </div>
        </div>

        {/* 4. Voting Status (Deadline or Finalized Result) */}
        {paper.status !== 'PENDING' ? (
          <FinalizedResult paper={paper} finalizedEvent={finalizedEvent} />
        ) : (
          <div className="rounded-3xl border border-white/5 bg-surface p-8 shadow-[inset_0_0_30px_rgba(40,180,249,0.03)]">
            <h3 className="text-lg font-bold text-slate-200 mb-4 flex items-center gap-2 font-space">
              <Clock size={20} className={isExpired ? "text-[#F87171]" : "text-primary"} />
              {isExpired ? 'Voting Closed' : 'Time Remaining'}
            </h3>
            <p
              className={`font-mono text-2xl font-bold bg-bgDark px-4 py-2 rounded-xl border inline-block ${
                isExpired ? 'text-[#F87171] border-[#EF4444]/30' : 'text-primary border-primary/30 glow-text'
              }`}
            >
              {timeRemaining}
            </p>
            {canFinalize && (
              <button
                onClick={async () => {
                  await signAndExecuteTransaction(
                    buildFinalizePaperTransaction(paperId)
                  );
                }}
                className="mt-6 w-full rounded-xl bg-cta/10 px-6 py-4 text-lg font-bold text-cta transition-all hover:bg-cta hover:text-white hover:glow-border border border-cta/50"
              >
                Finalize Results
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function FinalizedResult({
  paper,
  finalizedEvent,
}: {
  paper: NonNullable<ReturnType<typeof usePaper>['paper']>;
  finalizedEvent: ReturnType<typeof useFinalizedEvent>;
}) {
  if (!paper) return null;

  const isApproved = paper.status === 'APPROVED';

  return (
    <div
      className={`rounded-3xl border p-8 shadow-[inset_0_0_30px_rgba(40,180,249,0.03)] ${
        isApproved
          ? 'border-[#10B981]/30 bg-[#10B981]/5'
          : 'border-[#EF4444]/30 bg-[#EF4444]/5'
      }`}
    >
      <div className="flex items-center justify-center gap-3 mb-8">
        <CheckCircle
          size={32}
          className={isApproved ? 'text-[#34D399]' : 'text-[#F87171]'}
        />
        <h2
          className={`text-3xl font-bold font-space tracking-wide ${
            isApproved ? 'text-[#34D399]' : 'text-[#F87171]'
          }`}
        >
          {isApproved ? 'Approved' : 'Rejected'}
        </h2>
      </div>
      <div className="grid grid-cols-2 gap-6 text-base font-medium">
        <div className="bg-bgDark rounded-2xl p-6 border border-[#10B981]/20 shadow-sm text-center">
          <p className="text-[#34D399]/70 mb-2">Approve votes</p>
          <p className="font-bold text-4xl text-[#34D399] font-mono">
            {paper.approveCount}
          </p>
        </div>
        <div className="bg-bgDark rounded-2xl p-6 border border-[#EF4444]/20 shadow-sm text-center">
          <p className="text-[#F87171]/70 mb-2">Reject votes</p>
          <p className="font-bold text-4xl text-[#F87171] font-mono">
            {paper.rejectCount}
          </p>
        </div>
      </div>
    </div>
  );
}
