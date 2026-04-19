import type { PaperStatus } from '@/types';

const CONFIG: Record<PaperStatus, { label: string; className: string }> = {
  PENDING: {
    label: 'Pending',
    className: 'bg-[#F59E0B]/10 text-[#FBBF24] border-[#F59E0B]/30 shadow-[0_0_10px_rgba(245,158,11,0.1)]',
  },
  APPROVED: {
    label: 'Approved',
    className: 'bg-[#10B981]/10 text-[#34D399] border-[#10B981]/30 shadow-[0_0_10px_rgba(16,185,129,0.1)]',
  },
  REJECTED: {
    label: 'Rejected',
    className: 'bg-[#EF4444]/10 text-[#F87171] border-[#EF4444]/30 shadow-[0_0_10px_rgba(239,68,68,0.1)]',
  },
};

export function StatusBadge({ status }: { status: PaperStatus }) {
  const config = CONFIG[status];
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  );
}