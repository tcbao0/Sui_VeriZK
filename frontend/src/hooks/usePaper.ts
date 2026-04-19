'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { getFullnodeUrl, SuiClient } from '@mysten/sui/client';
import type { Paper, PaperStatus } from '@/types';

const network = (
  process.env.NEXT_PUBLIC_SUI_NETWORK ?? 'testnet'
) as 'mainnet' | 'testnet' | 'devnet';

const client = new SuiClient({ url: getFullnodeUrl(network) });
const PACKAGE_ID = process.env.NEXT_PUBLIC_PACKAGE_ID ?? '';
const ORIGINAL_PACKAGE_ID = process.env.NEXT_PUBLIC_ORIGINAL_PACKAGE_ID ?? PACKAGE_ID;
const EVENT_PACKAGE_IDS = Array.from(new Set([PACKAGE_ID, ORIGINAL_PACKAGE_ID].filter(Boolean)));

function parsePaperContent(
  content: unknown,
  id: string
): Omit<Paper, 'id' | 'author' | 'blobId' | 'title'> & Partial<Paper> {
  const c = content as Record<string, unknown>;
  const fields = c.fields as Record<string, unknown> | undefined;

  return {
    author: (fields?.author as string) ?? '',
    blobId: (fields?.blob_id as string) ?? '',
    title: (fields?.title as string) ?? '',
    status: (['PENDING', 'APPROVED', 'REJECTED'][(fields?.status as number) ?? 0] as PaperStatus) ?? 'PENDING',
    approveCount: Number(fields?.approve_count ?? 0),
    rejectCount: Number(fields?.reject_count ?? 0),
    createdAt: Number(fields?.created_at ?? 0),
    deadline: Number(fields?.deadline ?? 0),
    merkleRoot: (fields?.merkle_root as string) ?? '',
    verificationKey: (fields?.verification_key as string) ?? '',
  };
}

/**
 * Hook to fetch a single paper by ID.
 */
export function usePaper(paperId: string | undefined) {
  const [paper, setPaper] = useState<Paper | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPaper = useCallback(async () => {
    if (!paperId) return;

    setLoading(true);
    setError(null);

    try {
      const obj = await client.getObject({
        id: paperId,
        options: { showContent: true },
      });

      if (!obj.data) {
        throw new Error('Paper not found');
      }

      const parsed = parsePaperContent(obj.data.content, paperId);
      setPaper({
        id: paperId,
        ...parsed,
      } as Paper);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to fetch paper');
    } finally {
      setLoading(false);
    }
  }, [paperId]);

  useEffect(() => {
    void fetchPaper();
  }, [fetchPaper]);

  return { paper, loading, error, refetch: fetchPaper };
}

/**
 * Hook to fetch all papers (via PaperCreated events).
 */
export function usePaperList() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fetchingRef = useRef(false);

  const fetchAll = useCallback(async () => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const eventResults = await Promise.all(
        EVENT_PACKAGE_IDS.map((pkgId) =>
          client.queryEvents({
            query: {
              MoveEventType: `${pkgId}::utils::PaperCreatedEvent`,
            },
            limit: 50,
          })
        )
      );

      const events = eventResults.flatMap((result) => result.data);

      // Extract paper IDs from PaperCreated events
      const paperIds: string[] = events
        .map((e) => (e.parsedJson as Record<string, string>)?.paper_id)
        .filter((id): id is string => Boolean(id));

      // Deduplicate
      const uniqueIds = paperIds.filter((id, index) => paperIds.indexOf(id) === index);

      // Fetch each paper's full data
      const results = await Promise.allSettled(
        uniqueIds.map((id) =>
          client.getObject({ id, options: { showContent: true } })
        )
      );

      const parsedPapers: Paper[] = [];
      results.forEach((result, i) => {
        if (result.status === 'fulfilled' && result.value.data) {
          const id = uniqueIds[i];
          const parsed = parsePaperContent(result.value.data.content, id);
          parsedPapers.push({ id, ...parsed } as Paper);
        }
      });

      // Sort by creation time (newest first)
      parsedPapers.sort((a, b) => b.createdAt - a.createdAt);
      setPapers(parsedPapers);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to fetch papers');
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  }, []);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  return { papers, loading, error, refetch: fetchAll };
}
