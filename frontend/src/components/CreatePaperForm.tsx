'use client';

import { useState } from 'react';
import { uploadToWalrusWithProgress } from '@/lib/walrus';
import { buildCreatePaperTransaction } from '@/lib/sui';
import { useRouter } from 'next/navigation';
import { useWallet } from '@/hooks/useWallet';

export function CreatePaperForm() {
  const router = useRouter();
  const { connected, signAndExecuteTransaction } = useWallet();
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [txDigest, setTxDigest] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !title.trim()) {
      setError('Please provide both title and PDF file.');
      return;
    }

    setError(null);
    setUploading(true);

    try {
      // Upload to Walrus with progress
      const uploadResult = await uploadToWalrusWithProgress(
        file,
        setUploadProgress
      );

      // Create paper on Sui
      const tx = buildCreatePaperTransaction(uploadResult.blobId, title.trim());
      const result = await signAndExecuteTransaction(tx);
      setTxDigest('digest' in result ? result.digest : null);

      // Redirect after success
      setTimeout(() => router.push('/'), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Title */}
      <div>
        <label className="block text-sm font-bold text-slate-300 mb-2 font-space">
          Paper Title
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter the title of your paper"
          className="w-full rounded-xl border border-white/10 bg-surface px-4 py-3 text-slate-200 placeholder-slate-600 focus:border-primary focus:glow-border focus:outline-none focus:ring-0 font-medium transition-all"
          maxLength={200}
        />
      </div>

      {/* File Upload */}
      <div>
        <label className="block text-sm font-bold text-slate-300 mb-2 font-space">
          PDF File
        </label>
        <div className="rounded-xl border border-dashed border-white/20 bg-surface p-8 text-center hover:border-primary hover:bg-primary/5 transition-all hover:glow-border">
          <input
            type="file"
            accept=".pdf"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="hidden"
            id="pdf-upload"
          />
          <label htmlFor="pdf-upload" className="cursor-pointer block w-full h-full">
            {file ? (
              <div>
                <p className="text-primary font-bold glow-text">{file.name}</p>
                <p className="text-sm font-medium text-slate-500 mt-1">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            ) : (
              <div>
                <p className="text-primary font-bold">Click to upload PDF</p>
                <p className="text-sm font-medium text-slate-500 mt-1">Max 10MB</p>
              </div>
            )}
          </label>
        </div>

        {/* Upload progress */}
        {uploading && (
          <div className="mt-4">
            <div className="h-1.5 rounded-full bg-bgDark overflow-hidden border border-white/5">
              <div
                className="h-full bg-primary glow-border transition-all"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <p className="text-xs font-bold text-primary mt-2 text-right">
              Uploading... {uploadProgress}%
            </p>
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/5 p-4 shadow-sm">
          <p className="text-[#F87171] text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Success */}
      {txDigest && (
        <div className="rounded-xl border border-[#10B981]/30 bg-[#10B981]/5 p-4 shadow-sm">
          <p className="text-[#34D399] text-sm font-medium">
            Paper created! Tx: {txDigest.slice(0, 10)}...
          </p>
        </div>
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={!connected || uploading || !file || !title}
        className="w-full rounded-xl bg-cta/10 border border-cta/50 px-4 py-4 font-bold text-cta transition-all hover:bg-cta hover:text-white hover:glow-border disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {uploading ? 'Uploading & Creating...' : 'Submit Paper'}
      </button>
    </form>
  );
}
