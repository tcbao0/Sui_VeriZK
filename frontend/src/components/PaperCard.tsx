import type { Paper } from '@/types';
import { StatusBadge } from './StatusBadge';
import { walrusBlobUrl } from '@/lib/walrus';
import { Clock } from 'lucide-react';
import Link from 'next/link';

interface Props {
  paper: Paper;
  onUpdate?: () => void;
}

export function PaperCard({ paper }: Props) {
  const isExpired = Date.now() > paper.deadline;
  const timeLeft = isExpired
    ? 'Closed'
    : `${Math.max(0, Math.ceil((paper.deadline - Date.now()) / 1000))}s`;

  const totalVotes = paper.approveCount + paper.rejectCount;

  return (
    <Link href={`/paper/${paper.id}`}>
      <div className="group rounded-3xl border border-white/5 bg-surface p-8 transition-all hover:bg-surface/80 hover:glow-border hover:border-primary/30 relative overflow-hidden shadow-[inset_0_0_20px_rgba(40,180,249,0.01)] hover:shadow-[inset_0_0_30px_rgba(40,180,249,0.05)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-6 relative z-10">
          <div>
            <h3 className="text-2xl font-bold text-slate-100 group-hover:text-primary transition-colors font-space tracking-wide">
              {paper.title || 'Untitled Paper'}
            </h3>
            <p className="text-sm font-medium text-slate-500 mt-2">
              Author: <span className="text-primary bg-primary/5 px-2 py-0.5 rounded font-mono">{paper.author ? `${paper.author.slice(0, 8)}...${paper.author.slice(-6)}` : 'Loading...'}</span>
            </p>
          </div>
          <StatusBadge status={paper.status} />
        </div>

        <div className="flex items-center justify-between text-sm font-medium text-slate-400">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 bg-bgDark border border-white/5 px-2.5 py-1 rounded-md text-primary">
              <Clock size={14} className="stroke-[2]" />
              {timeLeft}
            </span>
            <span className="bg-bgDark border border-white/5 px-2.5 py-1 rounded-md text-primary">{totalVotes} votes</span>
          </div>
          <span className="font-mono text-xs text-slate-500 bg-bgDark px-2 py-1 rounded-md border border-white/5">
            {paper.author ? `${paper.author.slice(0, 6)}...${paper.author.slice(-4)}` : 'Loading...'}
          </span>
        </div>

        {totalVotes > 0 && (
          <div className="mt-4 h-1.5 rounded-full bg-bgDark overflow-hidden border border-white/5">
            <div
              className="h-full bg-primary glow-border transition-all"
              style={{
                width: `${(paper.approveCount / Math.max(totalVotes, 1)) * 100}%`,
              }}
            />
          </div>
        )}
      </div>
    </Link>
  );
}