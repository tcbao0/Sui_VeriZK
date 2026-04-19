import type { ReviewEvent } from '@/types';

interface Props {
  events: ReviewEvent[];
}

export function CommentFeed({ events }: Props) {
  if (events.length === 0) {
    return (
      <div className="rounded-3xl border border-white/5 bg-surface p-8 shadow-[inset_0_0_30px_rgba(40,180,249,0.03)]">
        <h3 className="text-lg font-bold text-slate-200 mb-4 font-space">Anonymous Comments</h3>
        <p className="text-base font-medium text-slate-500">No comments yet.</p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-white/5 bg-surface p-8 shadow-[inset_0_0_30px_rgba(40,180,249,0.03)]">
      <h3 className="text-lg font-bold text-slate-200 mb-6 font-space">
        Anonymous Comments ({events.length})
      </h3>
      <div className="space-y-4">
        {events.map((event, idx) => (
          <div key={idx} className="border-b border-white/5 pb-4 last:border-0">
            <div className="flex items-center gap-2 mb-2">
              <span
                className={`text-sm font-bold px-3 py-1.5 rounded-md border ${
                  event.vote
                    ? 'bg-[#10B981]/10 text-[#34D399] border-[#10B981]/30'
                    : 'bg-[#EF4444]/10 text-[#F87171] border-[#EF4444]/30'
                }`}
              >
                {event.vote ? 'Approved' : 'Rejected'}
              </span>
              <span className="text-sm font-medium text-slate-500">
                {event.timestamp > 0
                  ? new Date(event.timestamp).toLocaleTimeString()
                  : 'Just now'}
              </span>
            </div>
            {event.comment && (
              <p className="text-base font-medium text-slate-300 italic">&ldquo;{event.comment}&rdquo;</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}