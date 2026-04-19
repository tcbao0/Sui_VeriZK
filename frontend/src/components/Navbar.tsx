'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { WalletConnect } from './WalletConnect';
import { LayoutDashboard, CheckSquare, Upload } from 'lucide-react';
import { useCurrentAccount } from '@mysten/dapp-kit';

export function Navbar() {
  const pathname = usePathname();
  const account = useCurrentAccount();

  // Do not show the top navbar on the landing page if the user is not connected.
  // The landing page has its own Hero section for login.
  if (pathname === '/' && !account) {
    return null;
  }

  const tabs = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Review', href: '/review', icon: CheckSquare },
    { name: 'Upload', href: '/create', icon: Upload },
  ];

  return (
    <header className="mb-8 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-6">
      <div className="flex items-center gap-8">
        <Link href={account ? '/dashboard' : '/'} className="shrink-0 flex flex-col items-start hover:opacity-80 transition-opacity">
          <h1 className="text-3xl sm:text-4xl font-bold font-space text-transparent bg-clip-text bg-gradient-to-r from-primary to-cta glow-text tracking-wider">
            VeriZK
          </h1>
          <span className="text-[10px] font-bold text-primary/80 uppercase tracking-widest ml-1 glow-text-purple">on Sui</span>
        </Link>
        
        {/* Navigation Tabs */}
        {account && (
          <nav className="hidden sm:flex items-center gap-2 bg-surface border border-white/5 p-1 rounded-xl shadow-[inset_0_0_20px_rgba(40,180,249,0.02)]">
            {tabs.map((tab) => {
              const isActive = pathname === tab.href;
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.name}
                  href={tab.href}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                    isActive
                      ? 'bg-primary/10 text-primary border border-primary/20 glow-border'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <Icon size={16} className={isActive ? 'stroke-[2.5]' : 'stroke-[2]'} />
                  {tab.name}
                </Link>
              );
            })}
          </nav>
        )}
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-4">
        {/* Mobile Nav */}
        {account && (
          <nav className="flex sm:hidden items-center gap-1 bg-surface border border-white/5 p-1 rounded-xl">
            {tabs.map((tab) => {
              const isActive = pathname === tab.href;
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.name}
                  href={tab.href}
                  className={`p-2 rounded-lg transition-all ${
                    isActive
                      ? 'bg-primary/10 text-primary border border-primary/20'
                      : 'text-slate-400'
                  }`}
                >
                  <Icon size={18} />
                </Link>
              );
            })}
          </nav>
        )}
        <WalletConnect />
      </div>
    </header>
  );
}
