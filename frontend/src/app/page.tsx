'use client';

import { useCurrentAccount } from '@mysten/dapp-kit';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { WalletConnect } from '@/components/WalletConnect';
import { ShieldCheck, Lock, Globe } from 'lucide-react';

export default function LandingPage() {
  const account = useCurrentAccount();
  const router = useRouter();

  // If connected, automatically go to dashboard
  useEffect(() => {
    if (account) {
      router.push('/dashboard');
    }
  }, [account, router]);

  // Don't flash the landing page if already connected
  if (account) {
    return <div className="h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] text-center px-4">
      
      {/* Hero Section */}
      <div className="flex flex-col items-center mb-6 hover:opacity-90 transition-opacity">
        <h1 className="text-6xl md:text-8xl font-bold font-space text-transparent bg-clip-text bg-gradient-to-r from-primary to-cta glow-text tracking-wider">
          VeriZK
        </h1>
        <span className="text-sm md:text-base font-bold text-primary/80 uppercase tracking-widest mt-2 glow-text-purple">on Sui</span>
      </div>
      
      <p className="text-lg md:text-xl text-slate-400 max-w-2xl mb-12 leading-relaxed">
        The future of <strong className="text-slate-200">Decentralized Science</strong>. 
        Submit, review, and finalize academic papers using absolute anonymity powered by 
        <span className="text-primary glow-text ml-1">Zero-Knowledge Proofs</span> on the Sui blockchain.
      </p>

      {/* Connect Wallet CTA */}
      <div className="bg-surface border border-white/10 p-8 rounded-3xl shadow-[inset_0_0_40px_rgba(40,180,249,0.03)] mb-16 flex flex-col items-center">
        <h3 className="text-xl font-bold text-slate-200 mb-6 font-space">Connect wallet to enter</h3>
        <div className="scale-125 origin-center">
          <WalletConnect />
        </div>
      </div>

      {/* Value Props */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-4xl text-left">
        <div className="bg-surface/50 border border-white/5 p-6 rounded-2xl">
          <ShieldCheck className="text-[#10B981] mb-4" size={32} />
          <h4 className="text-lg font-bold text-slate-200 mb-2 font-space">Trustless Verification</h4>
          <p className="text-sm text-slate-500">
            Reviews are backed by Groth16 ZK-Proofs. No central authority can manipulate the results.
          </p>
        </div>
        
        <div className="bg-surface/50 border border-white/5 p-6 rounded-2xl">
          <Lock className="text-cta mb-4" size={32} />
          <h4 className="text-lg font-bold text-slate-200 mb-2 font-space">Absolute Anonymity</h4>
          <p className="text-sm text-slate-500">
            Reviewers prove their credentials mathematically without ever revealing their wallet address.
          </p>
        </div>
        
        <div className="bg-surface/50 border border-white/5 p-6 rounded-2xl">
          <Globe className="text-primary mb-4" size={32} />
          <h4 className="text-lg font-bold text-slate-200 mb-2 font-space">Decentralized Storage</h4>
          <p className="text-sm text-slate-500">
            Papers are uploaded securely to Walrus. References are permanently stored on Sui.
          </p>
        </div>
      </div>

    </div>
  );
}
