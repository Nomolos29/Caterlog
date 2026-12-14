"use client";

import { createRealtimeClient, type SealedLiveQuery } from "@neon/realtime/client";
import { api } from "./api";

const NEON_REALTIME_URL = process.env.NEXT_PUBLIC_NEON_REALTIME_URL || "";

/**
 * Subscribes to a sealed Neon Realtime live query on Lakebase Postgres (`orders` or `products`)
 * and triggers `onUpdate` whenever the query result changes.
 * Automatically no-ops in local development when Neon Realtime is not configured.
 */
export async function subscribeToNeonRealtime(
  vendorId: string,
  onUpdate: (rows: readonly Record<string, unknown>[]) => void
): Promise<() => void> {
  const sealedResult = await api.sealRealtimeQuery("orders", vendorId, 50);
  const realtimeUrl = sealedResult?.realtimeUrl || NEON_REALTIME_URL;
  if (!sealedResult?.sealed || !realtimeUrl) {
    return () => {};
  }

  const client = createRealtimeClient({
    url: realtimeUrl,
  });

  const subscription = client.subscribe(
    sealedResult.sealed as SealedLiveQuery<Record<string, unknown>>
  );

  const removeListener = subscription.onChange((snapshot) => {
    if (snapshot.data) {
      onUpdate(snapshot.data);
    }
  });

  return () => {
    removeListener();
    subscription.unsubscribe();
    client.close();
  };
}
