'use client';

import { usePaperList } from '@/hooks/usePaper';
import { PaperCard } from '@/components/PaperCard';
import Link from 'next/link';
import { Plus } from 'lucide-react';

export default function HomePage() {
  const { papers, loading, refetch } = usePaperList();

  return (
    <div>
      {/* Header */}
      <div className="mb-8 flex items-center justify-between bg-surface p-6 rounded-2xl border border-white/10 shadow-[inset_0_0_20px_rgba(40,180,249,0.05)]">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 font-space tracking-wide">Dashboard</h2>
          <p className="text-sm font-medium text-slate-400 mt-1">
            Explore all scientific papers on the network
          </p>
        </div>
        <Link
          href="/create"
          className="flex items-center gap-2 rounded-xl bg-cta/10 border border-cta/30 px-6 py-3 text-sm font-bold text-cta transition-all hover:bg-cta hover:text-white hover:glow-border hover:border-cta"
        >
          <Plus size={18} className="stroke-[3]" />
          Submit Paper
        </Link>
      </div>

      {/* Paper List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse rounded-2xl border border-white/5 bg-surface p-6 h-32" />
          ))}
        </div>
      ) : papers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-surface/50 p-16 text-center">
          <p className="text-slate-500 font-medium text-lg font-space">
            No papers yet. Be the first to submit a paper for review!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {papers.map((paper) => (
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
  // Implemented via usePaperList internal polling
  void interval;
  void onRefresh;
  return null;
}