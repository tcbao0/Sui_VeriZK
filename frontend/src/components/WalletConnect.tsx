'use client';

import { ConnectButton } from '@mysten/dapp-kit';
import { useWallet } from '@/hooks/useWallet';
import { Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';

export function WalletConnect() {
  const { address, connected, connecting, disconnect } = useWallet();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return <div className="w-36 h-[44px] rounded-xl bg-surface animate-pulse border border-white/5" />;
  }

  if (!connected) {
    return (
      <ConnectButton
        connectText={connecting ? 'Connecting...' : 'Connect Wallet'}
        className="flex items-center gap-2 rounded-xl bg-primary/10 border border-primary/30 px-5 py-2.5 text-sm font-bold text-primary transition-all hover:bg-primary hover:text-white hover:glow-border disabled:opacity-50"
      />
    );
  }

  if (connected && address) {
    return (
      <button
        onClick={() => void disconnect()}
        className="flex items-center gap-2 rounded-xl border border-primary/30 bg-surface px-5 py-2.5 text-sm font-bold text-primary hover:bg-primary/5 hover:border-primary transition-all hover:glow-border"
      >
        <Wallet size={14} />
        {address.slice(0, 6)}...{address.slice(-4)}
      </button>
    );
  }

  return null;
}
