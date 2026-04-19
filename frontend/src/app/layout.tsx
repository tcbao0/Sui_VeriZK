import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { AppProviders } from '@/components/AppProviders';

export const metadata: Metadata = {
  title: process.env.NEXT_PUBLIC_APP_NAME ?? 'VeriZK',
  description: 'ZK Anonymous Peer Review on Sui Blockchain',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-bgDark text-slate-300 font-sans selection:bg-primary/30" suppressHydrationWarning>
        <AppProviders>
          <main className="container mx-auto max-w-5xl px-4 py-8">
            <Navbar />
            {children}
          </main>
        </AppProviders>
      </body>
    </html>
  );
}
