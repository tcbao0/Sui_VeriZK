'use client';

import { CreatePaperForm } from '@/components/CreatePaperForm';

export default function CreatePage() {
  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-6 text-slate-100 font-space tracking-wide">Submit a New Paper</h2>

      <div className="bg-surface p-8 rounded-2xl border border-white/5 shadow-[inset_0_0_20px_rgba(40,180,249,0.02)]">
        <CreatePaperForm />
      </div>

      {/* How it works */}
      <div className="mt-8 rounded-2xl border border-white/5 bg-surface p-6 shadow-[inset_0_0_20px_rgba(40,180,249,0.02)]">
        <h3 className="text-sm font-bold text-primary mb-3 font-space tracking-widest uppercase">How it works</h3>
        <ol className="space-y-2 text-sm font-medium text-slate-400">
          <li>1. Your PDF is uploaded directly to Walrus (decentralized storage)</li>
          <li>2. A reference (blob_id) is stored on Sui blockchain</li>
          <li>3. Your paper enters the 5-minute voting window</li>
          <li>4. Anonymous reviewers use ZK proofs to vote</li>
        </ol>
      </div>
    </div>
  );
}