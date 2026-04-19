'use client';

import { usePaperList } from '@/hooks/usePaper';
import { PaperCard } from '@/components/PaperCard';
import { CheckSquare } from 'lucide-react';
import { useMemo } from 'react';

export default function ReviewPage() {
  const { papers, loading, refetch } = usePaperList();

  const pendingPapers = useMemo(() => {
    return papers.filter((p) => p.status === 'PENDING');
  }, [papers]);

  return (
    <div>
      {/* Header */}
      <div className="mb-8 flex items-center justify-between bg-surface p-6 rounded-2xl border border-white/10 shadow-[inset_0_0_20px_rgba(40,180,249,0.05)]">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 font-space tracking-wide">Needs Review</h2>
          <p className="text-sm font-medium text-slate-400 mt-1">
            Papers waiting for community consensus
          </p>
        </div>
        <div className="bg-[#F59E0B]/10 border border-[#F59E0B]/30 px-4 py-2 rounded-lg flex items-center gap-2 text-[#FBBF24]">
          <CheckSquare size={18} />
          <span className="font-bold">{pendingPapers.length} Pending</span>
        </div>
      </div>

      {/* Paper List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="animate-pulse rounded-2xl border border-white/5 bg-surface p-6 h-32" />
          ))}
        </div>
      ) : pendingPapers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-surface/50 p-16 text-center">
          <p className="text-slate-500 font-medium text-lg font-space">
            All caught up! No papers currently need review.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pendingPapers.map((paper) => (
            <PaperCard key={paper.id} paper={paper} onUpdate={refetch} />
          ))}
        </div>
      )}

      {/* Auto-refresh */}
      <AutoRefresh interval={10000} onRefresh={refetch} />
    </div>
  );
}

function AutoRefresh({
  interval,
  onRefresh,
}: {
  interval: number;
  onRefresh: () => void;
}) {
  void interval;
  void onRefresh;
  return null;
}
