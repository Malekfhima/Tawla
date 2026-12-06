"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import {
  fetchActiveOrdersAction,
  fetchOrderAction,
} from "@/app/staff/actions";
import type { ActiveOrderView } from "@/types/app";

export type RealtimeConnectionState = "connecting" | "connected" | "reconnecting";

/** Two boards may live on the same page: each hook instance needs its own channel. */
let channelSequence = 0;

interface UseRealtimeOrdersResult {
  orders: ActiveOrderView[];
  connectionState: RealtimeConnectionState;
  refresh: () => Promise<void>;
}

/**
 * Keeps the kitchen board in sync with `orders`:
 *  - initial load through a server action (staff session, RLS enforced);
 *  - INSERT / UPDATE subscriptions, with a targeted refetch so table numbers
 *    and lines are always complete;
 *  - de-duplication by order id;
 *  - automatic reconnection with exponential backoff;
 *  - full cleanup when the component unmounts.
 */
export function useRealtimeOrders(initialOrders: ActiveOrderView[]): UseRealtimeOrdersResult {
  const [orders, setOrders] = useState<ActiveOrderView[]>(initialOrders);
  const [connectionState, setConnectionState] = useState<RealtimeConnectionState>("connecting");
  const instanceRef = useRef(0);
  if (instanceRef.current === 0) instanceRef.current = ++channelSequence;

  const upsert = useCallback((order: ActiveOrderView) => {
    setOrders((current) => {
      const index = current.findIndex((candidate) => candidate.id === order.id);
      if (index === -1) return [...current, order];
      const next = [...current];
      next[index] = order;
      return next;
    });
  }, []);

  const remove = useCallback((orderId: string) => {
    setOrders((current) => current.filter((order) => order.id !== orderId));
  }, []);

  const refresh = useCallback(async () => {
    const result = await fetchActiveOrdersAction();
    if (result.ok) setOrders(result.data);
  }, []);

  useEffect(() => {
    let disposed = false;
    let retryCount = 0;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let channel: RealtimeChannel | null = null;
    const supabase = createClient();

    async function handleChange(orderId: string | undefined) {
      if (!orderId || disposed) return;

      const result = await fetchOrderAction(orderId);
      if (disposed || !result.ok) return;

      if (result.data) {
        upsert(result.data);
      } else {
        // The order moved to served/cancelled: drop it from the active board.
        remove(orderId);
      }
    }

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
        .channel(`staff-orders-${instanceRef.current}-${retryCount}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "orders" },
          (payload) => {
            const id = (payload.new as { id?: string }).id;
            void handleChange(id);
          },
        )
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "orders" },
          (payload) => {
            const id = (payload.new as { id?: string }).id;
            void handleChange(id);
          },
        )
        // A dish marked ready elsewhere must refresh its order on every board.
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "order_items" },
          (payload) => {
            const orderId = (payload.new as { order_id?: string }).order_id;
            void handleChange(orderId);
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
  }, [refresh, remove, upsert]);

  return { orders, connectionState, refresh };
}
