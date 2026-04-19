'use client';

import {
  useCurrentAccount,
  useCurrentWallet,
  useDisconnectWallet,
  useSignAndExecuteTransaction,
} from '@mysten/dapp-kit';
import type { WalletState } from '@/types';

type SuiChain = `sui:${'testnet' | 'devnet' | 'mainnet' | 'localnet'}`;
type WalletTransaction = {
  serialize: () => string;
};

/**
 * Hook for managing Sui wallet connection.
 * Uses @mysten/dapp-kit wallet state and transaction helpers.
 */
export function useWallet() {
  const account = useCurrentAccount();
  const currentWallet = useCurrentWallet();
  const disconnectMutation = useDisconnectWallet();
  const signAndExecuteMutation = useSignAndExecuteTransaction();

  const state: WalletState = {
    address: account?.address ?? null,
    connected: !!account,
    connecting: currentWallet.connectionStatus === 'connecting',
    error: null,
  };

  return {
    ...state,
    currentWallet: currentWallet.currentWallet,
    disconnect: async () => {
      if (!state.connected) return;
      await disconnectMutation.mutateAsync();
    },
    signAndExecuteTransaction: async (transaction: WalletTransaction) => {
      const chain: SuiChain = `sui:${(process.env.NEXT_PUBLIC_SUI_NETWORK ?? 'testnet') as
        | 'testnet'
        | 'devnet'
        | 'mainnet'
        | 'localnet'}`;
      const args = {
        transaction: transaction.serialize(),
        chain,
        ...(account ? { account } : {}),
      };

      return signAndExecuteMutation.mutateAsync({
        ...args,
      });
    },
  };
}
