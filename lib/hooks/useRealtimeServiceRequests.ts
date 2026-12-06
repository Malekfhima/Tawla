"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { fetchServiceRequestsAction } from "@/app/staff/actions";
import type { ServiceRequestView } from "@/types/app";
import type { RealtimeConnectionState } from "@/lib/hooks/useRealtimeOrders";

/** Unique per hook instance, so several panels never share a channel. */
let channelSequence = 0;

interface UseRealtimeServiceRequestsResult {
  requests: ServiceRequestView[];
  connectionState: RealtimeConnectionState;
  refresh: () => Promise<void>;
}

/**
 * Keeps the open service requests in sync for the staff board. Insert, update
 * and delete events each trigger a targeted refetch through a staff-only
 * server action, so RLS stays authoritative.
 */
export function useRealtimeServiceRequests(
  initialRequests: ServiceRequestView[],
): UseRealtimeServiceRequestsResult {
  const [requests, setRequests] = useState<ServiceRequestView[]>(initialRequests);
  const [connectionState, setConnectionState] =
    useState<RealtimeConnectionState>("connecting");
  const instanceRef = useRef(0);
  if (instanceRef.current === 0) instanceRef.current = ++channelSequence;

  const refresh = useCallback(async () => {
    const result = await fetchServiceRequestsAction();
    if (result.ok) setRequests(result.data);
  }, []);

  useEffect(() => {
    let disposed = false;
    let retryCount = 0;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let channel: RealtimeChannel | null = null;
    const supabase = createClient();

    function scheduleReconnect() {
      if (disposed) return;
      const delay = Math.min(30_000, 1_000 * 2 ** retryCount);
      retryCount += 1;
      retryTimer = setTimeout(connect, delay);
    }

    function connect() {
      if (disposed) return;

      if (channel) {
        void supabase.removeChannel(channel);
        channel = null;
      }

      const nextChannel = supabase
        .channel(`staff-service-requests-${instanceRef.current}-${retryCount}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "service_requests" },
          () => {
            if (!disposed) void refresh();
          },
        )
        .subscribe((status) => {
          if (disposed) return;

          if (status === "SUBSCRIBED") {
            retryCount = 0;
            setConnectionState("connected");
            void refresh();
            return;
          }

          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
            setConnectionState("reconnecting");
            scheduleReconnect();
          }
        });

      channel = nextChannel;
    }

    setConnectionState("connecting");
    void refresh();
    connect();

    function handleOnline() {
      if (disposed) return;
      setConnectionState("reconnecting");
      retryCount = 0;
      connect();
    }

    window.addEventListener("online", handleOnline);

    return () => {
      disposed = true;
      if (retryTimer) clearTimeout(retryTimer);
      window.removeEventListener("online", handleOnline);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [refresh]);

  return { requests, connectionState, refresh };
}
