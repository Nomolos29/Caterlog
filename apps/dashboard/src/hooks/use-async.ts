"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api";
import { notify } from "@/components/utility/feedback-provider";

export interface UseAsyncQueryOptions<T> {
  fetcher: (signal: AbortSignal) => Promise<T>;
  enabled?: boolean;
  pollIntervalMs?: number;
  pauseWhenHidden?: boolean;
  initialData?: T;
  onSuccess?: (data: T) => void;
  onError?: (error: Error) => void;
}

export interface UseAsyncQueryResult<T> {
  data: T | undefined;
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<T | undefined>;
}

/**
 * Race-condition-safe async query hook for dashboard views.
 * - Cancels previous in-flight requests via AbortController on unmount or re-fetch.
 * - Ignores out-of-order responses using a monotonic sequence counter.
 * - Automatically pauses polling when the tab is hidden or standby-locked.
 */
export function useAsyncQuery<T>(
  deps: React.DependencyList,
  {
    fetcher,
    enabled = true,
    pollIntervalMs,
    pauseWhenHidden = true,
    initialData,
    onSuccess,
    onError,
  }: UseAsyncQueryOptions<T>,
): UseAsyncQueryResult<T> {
  const [data, setData] = useState<T | undefined>(initialData);
  const [loading, setLoading] = useState<boolean>(enabled && initialData === undefined);
  const [error, setError] = useState<Error | null>(null);

  const seqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const standbyLockedRef = useRef(false);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onLocked = () => {
      standbyLockedRef.current = true;
    };
    const onUnlocked = () => {
      standbyLockedRef.current = false;
    };
    window.addEventListener("caterlog:standby-locked", onLocked);
    window.addEventListener("caterlog:standby-unlocked", onUnlocked);
    return () => {
      window.removeEventListener("caterlog:standby-locked", onLocked);
      window.removeEventListener("caterlog:standby-unlocked", onUnlocked);
    };
  }, []);

  const execute = useCallback(async (): Promise<T | undefined> => {
    if (!enabled) return undefined;
    if (standbyLockedRef.current) return undefined;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const reqSeq = ++seqRef.current;

    setLoading(true);
    setError(null);
    try {
      const result = await fetcherRef.current(controller.signal);
      if (controller.signal.aborted || reqSeq !== seqRef.current) {
        return undefined;
      }
      setData(result);
      onSuccessRef.current?.(result);
      return result;
    } catch (err) {
      if (controller.signal.aborted || reqSeq !== seqRef.current) {
        return undefined;
      }
      if (err instanceof DOMException && err.name === "AbortError") {
        return undefined;
      }
      const normalized =
        err instanceof Error ? err : new Error("Unexpected fetch failure.");
      setError(normalized);
      onErrorRef.current?.(normalized);
      return undefined;
    } finally {
      if (reqSeq === seqRef.current) {
        setLoading(false);
      }
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    void execute();
    return () => {
      abortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, execute, ...deps]);

  useEffect(() => {
    if (!enabled || !pollIntervalMs || pollIntervalMs <= 0) return;
    const id = window.setInterval(() => {
      if (pauseWhenHidden && typeof document !== "undefined" && document.hidden) {
        return;
      }
      if (standbyLockedRef.current) return;
      void execute();
    }, pollIntervalMs);
    return () => window.clearInterval(id);
  }, [enabled, pollIntervalMs, pauseWhenHidden, execute]);

  return { data, loading, error, refetch: execute };
}

export interface UseAsyncMutationOptions<TResult> {
  /** Prevents concurrent duplicate submissions while an action is in flight (default: true). */
  preventConcurrent?: boolean;
  /** Automatically toast errors via `notify.error` unless handled by `onError` (default: true). */
  notifyOnError?: boolean;
  fallbackErrorMessage?: string;
  onSuccess?: (result: TResult) => void;
  onError?: (error: Error) => void;
}

export interface UseAsyncMutationResult<TArgs extends unknown[], TResult> {
  run: (...args: TArgs) => Promise<TResult | undefined>;
  loading: boolean;
  error: Error | null;
  reset: () => void;
}

/**
 * Concurrency-locked async mutation hook for dashboard actions (withdrawals,
 * bookings, mirroring, settings writes, CSV exports).
 */
export function useAsyncMutation<TArgs extends unknown[], TResult>(
  action: (...args: TArgs) => Promise<TResult>,
  options: UseAsyncMutationOptions<TResult> = {},
): UseAsyncMutationResult<TArgs, TResult> {
  const {
    preventConcurrent = true,
    notifyOnError = true,
    fallbackErrorMessage = "Action could not be completed. Please try again.",
    onSuccess,
    onError,
  } = options;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const inFlightRef = useRef(false);

  const actionRef = useRef(action);
  actionRef.current = action;
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const run = useCallback(
    async (...args: TArgs): Promise<TResult | undefined> => {
      if (preventConcurrent && inFlightRef.current) {
        return undefined;
      }
      inFlightRef.current = true;
      setLoading(true);
      setError(null);
      try {
        const result = await actionRef.current(...args);
        onSuccessRef.current?.(result);
        return result;
      } catch (err) {
        const normalized =
          err instanceof ApiError || err instanceof Error
            ? err
            : new Error(fallbackErrorMessage);
        setError(normalized);
        if (onErrorRef.current) {
          onErrorRef.current(normalized);
        } else if (notifyOnError) {
          notify.error(normalized.message || fallbackErrorMessage);
        }
        return undefined;
      } finally {
        inFlightRef.current = false;
        setLoading(false);
      }
    },
    [preventConcurrent, notifyOnError, fallbackErrorMessage],
  );

  const reset = useCallback(() => setError(null), []);

  return { run, loading, error, reset };
}
