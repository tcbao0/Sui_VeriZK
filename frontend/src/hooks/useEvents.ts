'use client';

import { useEffect, useState } from 'react';
import { getFullnodeUrl, SuiClient } from '@mysten/sui/client';
import type { SuiEvent } from '@mysten/sui/client';
import type { ReviewEvent, FinalizedEvent, PaperStatus } from '@/types';

const client = new SuiClient({ url: getFullnodeUrl('testnet') });
const PACKAGE_ID = process.env.NEXT_PUBLIC_PACKAGE_ID ?? '';
const ORIGINAL_PACKAGE_ID = process.env.NEXT_PUBLIC_ORIGINAL_PACKAGE_ID ?? PACKAGE_ID;
const EVENT_PACKAGE_IDS = Array.from(new Set([PACKAGE_ID, ORIGINAL_PACKAGE_ID].filter(Boolean)));
const POLL_INTERVAL = 3000; // 3 seconds

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  return value as Record<string, unknown>;
}

function parseReviewEvents(data: SuiEvent[], paperId: string): ReviewEvent[] {
  return data
    .filter((e) => {
      const parsedJson = asRecord(e.parsedJson);
      const pid = parsedJson?.paper_id;
      return typeof pid === 'string' && pid === paperId;
    })
    .map((e) => {
      const parsedJson = asRecord(e.parsedJson);
      return {
        paperId: (parsedJson?.paper_id as string) ?? paperId,
        voter: (parsedJson?.voter as string) ?? '0x0',
        vote: Boolean(parsedJson?.vote),
        comment: (parsedJson?.comment as string) ?? '',
        timestamp: Number(e.timestampMs ?? 0),
      };
    });
}

/**
 * Hook to poll for review events on a specific paper.
 */
export function useReviewEvents(paperId: string): ReviewEvent[] {
  const [events, setEvents] = useState<ReviewEvent[]>([]);

  useEffect(() => {
    if (!paperId) return;

    let cancelled = false;

    const poll = async () => {
      try {
        const results = await Promise.all(
          EVENT_PACKAGE_IDS.map((pkgId) =>
            client.queryEvents({
              query: {
                MoveEventType: `${pkgId}::utils::ReviewEvent`,
              },
              limit: 100,
            })
          )
        );

        if (!cancelled) {
          setEvents(parseReviewEvents(results.flatMap((result) => result.data), paperId));
        }
      } catch {
        // Silently handle poll errors
      }
    };

    poll();
    const interval = setInterval(poll, POLL_INTERVAL);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [paperId]);

  return events;
}

/**
 * Hook to poll for finalized event on a specific paper.
 */
export function useFinalizedEvent(paperId: string): FinalizedEvent | null {
  const [event, setEvent] = useState<FinalizedEvent | null>(null);

  useEffect(() => {
    if (!paperId) return;

    const poll = async () => {
      try {
        const results = await Promise.all(
          EVENT_PACKAGE_IDS.map((pkgId) =>
            client.queryEvents({
              query: {
                MoveEventType: `${pkgId}::utils::FinalizedEvent`,
              },
              limit: 10,
            })
          )
        );
        const events = results.flatMap((result) => result.data);

        const found = events.find((e) => {
          const parsedJson = asRecord(e.parsedJson);
          return parsedJson?.paper_id === paperId;
        });

        const pj = found ? asRecord(found.parsedJson) : null;
        if (found && pj) {
          setEvent({
            paperId: (pj.paper_id as string) ?? paperId,
            status: (['PENDING', 'APPROVED', 'REJECTED'][(pj.status as number) ?? 0] as PaperStatus) ?? 'PENDING',
            approveCount: Number(pj.approve_count ?? 0),
            rejectCount: Number(pj.reject_count ?? 0),
            timestamp: Number(found.timestampMs ?? 0),
          });
        }
      } catch {
        // Silently handle poll errors
      }
    };

    poll();
    const interval = setInterval(poll, POLL_INTERVAL);

    return () => clearInterval(interval);
  }, [paperId]);

  return event;
}
