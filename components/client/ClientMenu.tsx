"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type {
  LoyaltyEarnResult,
  MenuItemView,
  MenuView,
  OrderStatus,
  OrderTrackingView,
} from "@/types/app";
import { getClientCopy } from "@/lib/i18n/client";
import { allergenOptions, dietOptions, filterMenuCategories } from "@/lib/menu/dietary";
import { remainingMinutes } from "@/lib/orders/eta";
import { createClient } from "@/lib/supabase/client";
import { DishImage } from "@/components/client/DishImage";
import { OrderRating } from "@/components/client/OrderRating";
import { ServiceRequestButtons } from "@/components/client/ServiceRequestButtons";
import { TableBill } from "@/components/client/TableBill";
import { TableOrders } from "@/components/client/TableOrders";

type Step = "menu" | "review" | "tracking";

const STATUS_ORDER: OrderStatus[] = ["new", "preparing", "ready", "served"];

function formatPrice(value: number, currency: string): string {
  return `${value.toFixed(2)} ${currency}`;
}

interface StoredCart {
  cart: Record<string, number>;
  shared: string[];
  person: string;
  note: string;
}

const cartKey = (token: string) => `tawla:cart:${token}`;
const orderKey = (token: string) => `tawla:order:${token}`;
const ordersKey = (token: string) => `tawla:orders:${token}`;
const placedKey = (orderId: string) => `tawla:placed:${orderId}`;

/** crypto.randomUUID only exists on HTTPS (and localhost): retries stay best effort elsewhere. */
function newRequestId(): string | undefined {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : undefined;
}

/** Remembers the orders placed by this browser for this table (max 20). */
function rememberOwnOrder(token: string, orderId: string): void {
  try {
    let ids: string[] = [];
    const raw = window.localStorage.getItem(ordersKey(token));
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        ids = parsed.filter((value): value is string => typeof value === "string");
      }
    }
    const next = [orderId, ...ids.filter((id) => id !== orderId)].slice(0, 20);
    window.localStorage.setItem(ordersKey(token), JSON.stringify(next));
    window.localStorage.setItem(orderKey(token), orderId);
  } catch {
    // Private mode: the in-memory state still shows the confirmation.
  }
}

function readStoredCart(token: string): StoredCart | null {
  try {
    const raw = window.localStorage.getItem(cartKey(token));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredCart>;
    if (!parsed.cart || typeof parsed.cart !== "object") return null;

    const cart: Record<string, number> = {};
    for (const [id, quantity] of Object.entries(parsed.cart)) {
      if (typeof quantity === "number" && quantity > 0 && quantity <= 20) {
        cart[id] = Math.floor(quantity);
      }
    }

    return {
      cart,
      shared: Array.isArray(parsed.shared)
        ? parsed.shared.filter((id): id is string => typeof id === "string")
        : [],
      person: typeof parsed.person === "string" ? parsed.person : "",
      note: typeof parsed.note === "string" ? parsed.note : "",
    };
  } catch {
    return null;
  }
}

interface ClientMenuProps {
  menu: MenuView;
  token: string;
}

export function ClientMenu({ menu, token }: ClientMenuProps) {
  const lang = menu.language;
  const copy = getClientCopy(lang);
  const [step, setStep] = useState<Step>("menu");
  const [simple, setSimple] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [selectedAllergens, setSelectedAllergens] = useState<Set<string>>(() => new Set());
  const [selectedDiets, setSelectedDiets] = useState<Set<string>>(() => new Set());
  const [search, setSearch] = useState("");
  const [selectedDish, setSelectedDish] = useState<MenuItemView | null>(null);
  const [draftQuantity, setDraftQuantity] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [placedAt, setPlacedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [unavailableIds, setUnavailableIds] = useState<Set<string>>(() => new Set());
  const [cart, setCart] = useState<Record<string, number>>({});
  const [shared, setShared] = useState<Set<string>>(() => new Set());
  const [person, setPerson] = useState("");
  const [note, setNote] = useState("");
  const [loyaltyOptIn, setLoyaltyOptIn] = useState(false);
  const [loyaltyPhone, setLoyaltyPhone] = useState("");
  const [loyaltyResult, setLoyaltyResult] = useState<LoyaltyEarnResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [tracking, setTracking] = useState<OrderTrackingView | null>(null);
  const [statusError, setStatusError] = useState(false);
  const [readyAnnounced, setReadyAnnounced] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const restoredRef = useRef(false);
  // Same cart, same id: "Réessayer" after a lost answer cannot order twice.
  const requestRef = useRef<{ signature: string; id: string | undefined } | null>(null);
  const dishDialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  // D — live sold-out: the staff one-gesture toggle reaches guests here.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("client-menu-availability")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "menu_items" },
        (payload) => {
          const row = payload.new as { id?: string; available?: boolean };
          if (!row.id || typeof row.available !== "boolean") return;

          setUnavailableIds((current) => {
            const next = new Set(current);
            if (row.available) next.delete(row.id as string);
            else next.add(row.id as string);
            return next;
          });

          if (!row.available) {
            setCart((current) => {
              if (!(row.id as string in current)) return current;
              const next = { ...current };
              delete next[row.id as string];
              return next;
            });
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  // B5: simple mode and the one-time guide are device preferences.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("tawla:simple") === "1";
      setSimple(stored);
      // B5: short first-visit guide, shown once per device.
      if (window.localStorage.getItem("tawla:guide") !== "1") {
        setGuideOpen(true);
      }
    } catch {
      // Private mode: defaults apply.
    }
  }, []);

  // Restore an in-flight order and the unsent cart after a reload or a tunnel.
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;

    const storedCart = readStoredCart(token);
    if (storedCart) {
      setCart(storedCart.cart);
      setShared(new Set(storedCart.shared));
      setPerson(storedCart.person);
      setNote(storedCart.note);
    }

    try {
      const storedOrder = window.localStorage.getItem(orderKey(token));
      if (storedOrder) {
        setOrderId(storedOrder);
        const storedPlacedAt = Number(window.localStorage.getItem(placedKey(storedOrder)));
        setPlacedAt(storedPlacedAt > 0 ? storedPlacedAt : null);
        setStep("tracking");
      }
    } catch {
      // Private mode: simply start fresh.
    }
  }, [token]);

  // Keep the unsent cart on the device so a failed send never loses it.
  useEffect(() => {
    if (restoredRef.current === false) return;
    if (step === "tracking") return;

    try {
      if (Object.keys(cart).length === 0) {
        window.localStorage.removeItem(cartKey(token));
        return;
      }
      const payload: StoredCart = { cart, shared: [...shared], person, note };
      window.localStorage.setItem(cartKey(token), JSON.stringify(payload));
    } catch {
      // Storage full or disabled: the order still works.
    }
  }, [cart, shared, person, note, step, token]);

  // Close the dish sheet with Escape and lock background scroll while open.
  useEffect(() => {
    if (!selectedDish) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setSelectedDish(null);
    }
    document.addEventListener("keydown", onKeyDown);
    dishDialogRef.current?.focus();
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selectedDish]);

  const flatItems = useMemo(
    () => menu.categories.flatMap((category) => category.items),
    [menu.categories],
  );

  const allergens = useMemo(() => allergenOptions(menu.categories), [menu.categories]);

  const diets = useMemo(() => dietOptions(menu.categories), [menu.categories]);

  const visibleCategories = useMemo(
    () =>
      filterMenuCategories(menu.categories, {
        excludedAllergens: selectedAllergens,
        requiredDiets: selectedDiets,
        search,
      }),
    [menu.categories, selectedAllergens, selectedDiets, search],
  );

  const cartLines = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, quantity]) => {
          const item = flatItems.find((candidate) => candidate.id === id);
          return item ? { item, quantity } : null;
        })
        .filter(
          (line): line is { item: (typeof flatItems)[number]; quantity: number } => line !== null,
        ),
    [cart, flatItems],
  );

  const total = cartLines.reduce((sum, line) => sum + line.item.price * line.quantity, 0);
  const itemCount = cartLines.reduce((sum, line) => sum + line.quantity, 0);
  const hasActiveFilter =
    search.trim() !== "" || selectedAllergens.size > 0 || selectedDiets.size > 0;

  // Poll the public tracking endpoint every 5 s. Only the unguessable order
  // UUID is used: no list of other tables is ever reachable.
  useEffect(() => {
    if (!orderId) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    async function poll() {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const response = await fetch(`/api/orders/${orderId}/status`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (cancelled) return;

        if (response.ok) {
          const data = (await response.json()) as OrderTrackingView;
          setTracking((current) => {
            if (current?.status !== "ready" && data.status === "ready") {
              setReadyAnnounced(true);
            }
            return data;
          });
          setStatusError(false);
          if (data.status !== "served" && data.status !== "cancelled") {
            timer = setTimeout(poll, 5000);
          }
          return;
        }

        if (response.status === 429) {
          timer = setTimeout(poll, 15_000);
          return;
        }

        setStatusError(true);
        timer = setTimeout(poll, 10_000);
      } catch (fetchError) {
        if (cancelled || (fetchError instanceof DOMException && fetchError.name === "AbortError")) {
          return;
        }
        setStatusError(true);
        timer = setTimeout(poll, 8000);
      }
    }

    void poll();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [orderId]);

  // The remaining time goes down on its own while the order is being cooked.
  useEffect(() => {
    if (!orderId) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, [orderId]);

  // Each step starts at its top, wherever the menu was scrolled to.
  const previousStepRef = useRef(step);
  useEffect(() => {
    if (previousStepRef.current === step) return;
    previousStepRef.current = step;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);

  // Highlight the category being read in the sticky bar.
  useEffect(() => {
    if (step !== "menu" || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.find((candidate) => candidate.isIntersecting);
        if (entry) setActiveCategory(entry.target.id.replace(/^cat-/, ""));
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    for (const category of visibleCategories) {
      const section = document.getElementById(`cat-${category.id}`);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [step, visibleCategories]);

  // Vibrate and announce once when the kitchen marks the order ready.
  useEffect(() => {
    if (!readyAnnounced) return;
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate([200, 120, 200]);
    }
  }, [readyAnnounced]);

  const changeQuantity = useCallback((itemId: string, delta: number) => {
    setCart((current) => {
      const next = { ...current };
      const quantity = Math.min(20, Math.max(0, (next[itemId] ?? 0) + delta));
      if (quantity === 0) {
        delete next[itemId];
        setShared((ids) => {
          if (!ids.has(itemId)) return ids;
          const updated = new Set(ids);
          updated.delete(itemId);
          return updated;
        });
      } else {
        next[itemId] = quantity;
      }
      return next;
    });
  }, []);

  function openDish(item: MenuItemView): void {
    setDraftQuantity(Math.max(1, cart[item.id] ?? 0));
    setSelectedDish(item);
  }

  function confirmDish(item: MenuItemView): void {
    changeQuantity(item.id, draftQuantity - (cart[item.id] ?? 0));
    setSelectedDish(null);
  }

  function toggleShared(itemId: string): void {
    setShared((current) => {
      const next = new Set(current);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  }

  async function submitOrder(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);

    const trimmedPerson = person.trim();
    if (!trimmedPerson || trimmedPerson.length > 40) {
      setError(copy.nameRequired);
      return;
    }

    if (cartLines.length === 0) return;

    if (loyaltyOptIn && loyaltyPhone.trim().length < 6) {
      setError(copy.loyaltyPhoneInvalid);
      return;
    }

    setSubmitting(true);

    const order = {
      token,
      person: trimmedPerson,
      note: note.trim() === "" ? undefined : note.trim(),
      items: cartLines.map((line) => ({
        menu_item_id: line.item.id,
        quantity: line.quantity,
        shared: shared.has(line.item.id),
      })),
    };
    const signature = JSON.stringify(order);
    if (requestRef.current?.signature !== signature) {
      requestRef.current = { signature, id: newRequestId() };
    }

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept-Language": lang },
        body: JSON.stringify({
          ...order,
          requestId: requestRef.current.id,
          ...(loyaltyOptIn
            ? { loyalty: { phone: loyaltyPhone.trim(), consent: true } }
            : {}),
        }),
      });

      const data = (await response.json()) as
        | { orderId: string; loyalty?: LoyaltyEarnResult | null }
        | { error: { messages?: Record<string, string> } };

      if (!response.ok || !("orderId" in data)) {
        const message =
          "error" in data ? data.error.messages?.[lang] ?? copy.genericError : copy.genericError;
        setError(message);
        return;
      }

      const sentAt = Date.now();
      requestRef.current = null;
      setPlacedAt(sentAt);
      setOrderId(data.orderId);
      setStep("tracking");
      setTracking(null);
      setStatusError(false);
      setReadyAnnounced(false);
      setLoyaltyResult(data.loyalty ?? null);
      setLoyaltyOptIn(false);
      setLoyaltyPhone("");

      rememberOwnOrder(token, data.orderId);
      try {
        window.localStorage.removeItem(cartKey(token));
        window.localStorage.setItem(placedKey(data.orderId), String(sentAt));
      } catch {
        // Private mode: the in-memory state still shows the confirmation.
      }

      setCart({});
      setShared(new Set());
      setNote("");
    } catch {
      setError(copy.genericError);
    } finally {
      setSubmitting(false);
    }
  }

  async function cancelOrder(): Promise<void> {
    if (!orderId) return;
    setError(null);
    setCancelling(true);

    try {
      const response = await fetch(`/api/orders/${orderId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept-Language": lang },
        body: JSON.stringify({ token }),
      });

      const data = (await response.json().catch(() => null)) as
        | { status?: string }
        | { error?: { messages?: Record<string, string> } }
        | null;

      if (!response.ok) {
        setError(
          (data && "error" in data ? data.error?.messages?.[lang] : undefined) ?? copy.genericError,
        );
        return;
      }

      setTracking((current) => (current ? { ...current, status: "cancelled" } : current));
      setReadyAnnounced(false);
    } catch {
      setError(copy.genericError);
    } finally {
      setCancelling(false);
    }
  }

  function toggleSimple(): void {
    const next = !simple;
    setSimple(next);
    try {
      window.localStorage.setItem("tawla:simple", next ? "1" : "0");
      if (next && window.localStorage.getItem("tawla:guide") !== "1") {
        setGuideOpen(true);
      }
    } catch {
      // Preference is not persisted, the mode still applies.
    }
  }

  function resetOrder(): void {
    if (orderId) {
      try {
        window.localStorage.removeItem(placedKey(orderId));
      } catch {
        // Nothing to clean up.
      }
    }
    setOrderId(null);
    setPlacedAt(null);
    setTracking(null);
    setStatusError(false);
    setReadyAnnounced(false);
    setLoyaltyResult(null);
    setStep("menu");
    try {
      window.localStorage.removeItem(orderKey(token));
    } catch {
      // Nothing to clean up.
    }
  }

  const status = tracking?.status ?? (orderId ? "new" : null);
  const currentIndex = status ? STATUS_ORDER.indexOf(status) : -1;
  const orderCode = tracking?.code ?? (orderId ? orderId.slice(0, 8) : "");
  const currency = menu.restaurant.currency;

  const waitMinutes = status
    ? remainingMinutes(status, tracking?.etaMinutes ?? 12, placedAt, now)
    : null;
  const activeFilterCount = selectedAllergens.size + selectedDiets.size;
  const selectedDishInCart = selectedDish ? (cart[selectedDish.id] ?? 0) > 0 : false;
  const selectedDishUnavailable = selectedDish ? unavailableIds.has(selectedDish.id) : false;

  return (
    <main
      dir={lang === "ar" ? "rtl" : "ltr"}
      className={`mx-auto min-h-dvh w-full max-w-2xl px-4 pb-36 pt-5 text-start sm:px-6 ${
        simple ? "simple-mode text-lg" : ""
      }`}
    >
      <header className="tawla-hero -mx-4 -mt-5 px-5 pb-14 pt-6 sm:-mx-6 sm:rounded-b-[2rem]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-brand-100">{menu.restaurant.name}</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">
              {copy.table} {menu.table.number}
            </h1>
          </div>
          <nav aria-label="Language" className="flex gap-1 rounded-full bg-black/20 p-1">
            {(["fr", "ar", "en"] as const).map((code) => (
              <Link
                key={code}
                href={`/t/${token}?lang=${code}`}
                aria-current={code === lang ? "true" : undefined}
                onClick={() => {
                  // C2: remember the choice for the next scan on this device.
                  document.cookie = `tawla_lang=${code}; path=/; max-age=31536000; samesite=lax`;
                }}
                className={`flex min-h-10 min-w-10 items-center justify-center rounded-full px-2 text-xs font-bold uppercase transition ${
                  code === lang ? "bg-white text-brand-800" : "text-white hover:bg-white/15"
                }`}
              >
                {code}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <ServiceRequestButtons token={token} language={lang} />
      <TableBill token={token} language={lang} />

      {orderCode && step === "tracking" ? (
        <section className="tawla-card mt-6 p-5 animate-fade-up">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="tawla-eyebrow">
              {copy.orderLabel} {orderCode}
            </p>
            {status === "ready" && (
              <span className="tawla-chip bg-emerald-100 text-emerald-800">
                ✓ {copy.dishReady}
              </span>
            )}
          </div>
          <h2
            className={`mt-1 text-2xl font-bold ${
              status === "cancelled" ? "text-ink-soft" : "text-emerald-700"
            }`}
          >
            {status === "cancelled" ? copy.status.cancelled : copy.orderSent}
          </h2>

          {status && status !== "cancelled" && (
            <p role="status" aria-live="polite" className="mt-3 text-lg font-semibold">
              {copy.status[status]}
            </p>
          )}

          {readyAnnounced && status === "ready" && (
            <p
              role="status"
              aria-live="assertive"
              className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-900"
            >
              🔔 {copy.readyAnnouncement}
            </p>
          )}

          {waitMinutes !== null && (
            <p className="mt-1 text-sm text-ink-soft">
              {waitMinutes > 0 ? copy.eta(waitMinutes) : copy.etaSoon}
            </p>
          )}

          {status !== "cancelled" && (
            <ol className="mt-5 grid grid-cols-4 gap-2">
              {STATUS_ORDER.map((stepName, index) => {
                const done = currentIndex >= index;
                const current = currentIndex === index;
                return (
                  <li key={stepName} className="flex flex-col items-center gap-1.5 text-center">
                    <span
                      aria-hidden="true"
                      className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm font-bold transition ${
                        done
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-cream-200 bg-white text-ink-soft"
                      } ${current ? "ring-4 ring-emerald-100" : ""}`}
                    >
                      {done ? "✓" : index + 1}
                    </span>
                    <span
                      className={`text-[11px] leading-tight ${
                        done ? "font-semibold text-ink" : "text-ink-soft"
                      }`}
                    >
                      {copy.status[stepName]}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}

          {tracking && tracking.items.length > 0 && status !== "cancelled" && (
            <div className="mt-5 rounded-xl border border-cream-200 bg-cream-50 p-3">
              <p className="tawla-eyebrow">{copy.dishes}</p>
              <ul className="mt-2 divide-y divide-cream-200 text-sm">
                {tracking.items.map((item) => {
                  // The kitchen may close a ticket without ticking every dish.
                  const itemReady = item.ready || status === "ready" || status === "served";
                  return (
                  <li key={item.id} className="flex items-center justify-between gap-2 py-2">
                    <span className={itemReady ? "text-ink-soft line-through" : "font-medium"}>
                      {item.quantity} × {item.name}
                      {item.shared && (
                        <span className="tawla-chip ms-2 bg-brand-50 text-brand-800">
                          {copy.sharedDish}
                        </span>
                      )}
                    </span>
                    <span
                      className={`tawla-chip ${
                        itemReady
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-cream-200 text-ink-soft"
                      }`}
                    >
                      {itemReady ? `✓ ${copy.dishReady}` : copy.dishPending}
                    </span>
                  </li>
                  );
                })}
              </ul>
            </div>
          )}

          {tracking && (
            <div className="mt-4 flex items-center justify-between border-t border-cream-200 pt-3 text-base font-bold">
              <span>{copy.total}</span>
              <span>{formatPrice(tracking.total, currency)}</span>
            </div>
          )}

          {loyaltyResult && (
            <p
              role="status"
              className="mt-3 rounded-xl bg-brand-50 p-2 text-xs font-semibold text-brand-900"
            >
              {copy.loyaltyStamps(loyaltyResult.stamps, loyaltyResult.threshold)}
              {loyaltyResult.rewardsAvailable > 0 && " 🎁"}
            </p>
          )}

          {status === "cancelled" && (
            <p className="mt-4 rounded-xl bg-cream-100 p-3 text-sm text-ink-soft">
              {copy.cancelledByYou}
            </p>
          )}

          {status === "new" && (
            <div className="mt-4">
              <button
                type="button"
                onClick={() => void cancelOrder()}
                disabled={cancelling}
                className="tawla-btn tawla-btn-secondary w-full"
              >
                {cancelling ? copy.cancelling : copy.cancelOrder}
              </button>
              <p className="mt-1 text-center text-[11px] text-ink-soft">{copy.cancelHint}</p>
            </div>
          )}

          {statusError && (
            <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-2 text-xs text-amber-800">
              {copy.offline}
            </p>
          )}

          {error && (
            <p role="alert" className="mt-3 rounded-xl bg-red-50 p-2 text-sm text-red-800">
              {error}
            </p>
          )}

          {status === "served" && orderId && <OrderRating orderId={orderId} language={lang} />}

          <button
            type="button"
            onClick={resetOrder}
            className="tawla-btn tawla-btn-secondary mt-6 w-full"
          >
            {copy.backToMenu}
          </button>
        </section>
      ) : step === "review" ? (
        <form onSubmit={submitOrder} className="tawla-card mt-6 space-y-4 p-4 animate-fade-up">
          <div>
            <h2 className="text-xl font-bold">{copy.reviewTitle}</h2>
            <p className="text-xs text-ink-soft">{copy.reviewHint}</p>
          </div>

          <ul className="divide-y divide-cream-200 text-sm">
            {cartLines.map((line) => (
              <li key={line.item.id} className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-semibold">
                    {line.item.name}
                    <span className="mt-0.5 block text-xs font-normal text-ink-soft">
                      {formatPrice(line.item.price, currency)} × {line.quantity}
                    </span>
                  </span>
                  <span className="font-bold">
                    {formatPrice(line.item.price * line.quantity, currency)}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`${copy.remove} ${line.item.name}`}
                      onClick={() => changeQuantity(line.item.id, -1)}
                      className="h-11 w-11 rounded-full border border-cream-200 bg-white text-lg font-bold hover:bg-cream-100"
                    >
                      −
                    </button>
                    <span className="w-8 text-center font-semibold">{line.quantity}</span>
                    <button
                      type="button"
                      aria-label={`${copy.add} ${line.item.name}`}
                      onClick={() => changeQuantity(line.item.id, 1)}
                      className="h-11 w-11 rounded-full border border-cream-200 bg-white text-lg font-bold hover:bg-cream-100"
                    >
                      +
                    </button>
                  </div>
                  <label className="ms-auto flex min-h-11 items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={shared.has(line.item.id)}
                      onChange={() => toggleShared(line.item.id)}
                      className="h-5 w-5 rounded border-cream-200 accent-brand-700"
                    />
                    {copy.forTable}
                  </label>
                </div>
              </li>
            ))}
          </ul>

          <p className="text-xs text-ink-soft">{copy.sharedHint}</p>

          <div className="flex items-center justify-between border-t border-cream-200 pt-3 text-lg font-bold">
            <span>{copy.total}</span>
            <span>{formatPrice(total, currency)}</span>
          </div>

          <label className="block text-sm font-semibold">
            {copy.yourName}
            <input
              value={person}
              onChange={(event) => setPerson(event.target.value)}
              maxLength={40}
              autoComplete="given-name"
              placeholder={copy.namePlaceholder}
              className="tawla-input mt-1.5"
            />
          </label>
          <p className="-mt-2 text-[11px] text-ink-soft">{copy.privacy}</p>

          <label className="block text-sm font-semibold">
            {copy.note}
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={200}
              rows={2}
              placeholder={copy.notePlaceholder}
              className="tawla-input mt-1.5"
            />
          </label>

          {menu.loyalty.enabled && (
            <fieldset className="rounded-xl border border-cream-200 bg-cream-50 p-3">
              <legend className="px-1 text-sm font-semibold">{copy.loyaltyTitle}</legend>
              <p className="text-xs text-ink-soft">{copy.loyaltyReward(menu.loyalty.threshold)}</p>
              <label className="mt-2 flex min-h-11 items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={loyaltyOptIn}
                  onChange={(event) => setLoyaltyOptIn(event.target.checked)}
                  className="h-5 w-5 rounded border-cream-200 accent-brand-700"
                />
                {copy.loyaltyConsent}
              </label>
              {loyaltyOptIn && (
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={loyaltyPhone}
                  onChange={(event) => setLoyaltyPhone(event.target.value)}
                  maxLength={20}
                  placeholder={copy.loyaltyPhone}
                  aria-label={copy.loyaltyPhone}
                  className="tawla-input mt-2"
                />
              )}
            </fieldset>
          )}

          <p className="text-center text-[11px] text-ink-soft">
            <a href={`/confidentialite?lang=${lang}`} className="underline">
              {copy.privacyLink}
            </a>
          </p>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <button
              type="submit"
              disabled={submitting || cartLines.length === 0}
              className="tawla-btn tawla-btn-primary min-h-12 flex-1"
            >
              {submitting ? copy.sending : error ? copy.retry : copy.send}
            </button>
            <button
              type="button"
              onClick={() => setStep("menu")}
              className="tawla-btn tawla-btn-secondary min-h-12"
            >
              {copy.modify}
            </button>
          </div>
        </form>
      ) : (
        <>
          <TableOrders token={token} language={lang} currency={currency} />

          <div className="sticky top-0 z-10 -mx-4 mt-4 border-b border-cream-200 bg-cream-50/95 px-4 pb-2 pt-3 backdrop-blur sm:-mx-6 sm:px-6">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <label htmlFor="dish-search" className="sr-only">
                  {copy.searchLabel}
                </label>
                <SearchIcon />
                <input
                  id="dish-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={copy.searchPlaceholder}
                  className="tawla-input tawla-search ps-10 pe-4"
                />
              </div>
              {(allergens.length > 0 || diets.length > 0) && (
                <button
                  type="button"
                  onClick={() => setFiltersOpen((current) => !current)}
                  aria-expanded={filtersOpen}
                  aria-controls="menu-filters"
                  aria-label={copy.filtersTitle}
                  className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition ${
                    filtersOpen || activeFilterCount > 0
                      ? "border-brand-700 bg-brand-50 text-brand-800"
                      : "border-cream-200 bg-white text-ink-soft"
                  }`}
                >
                  <FilterIcon />
                  {activeFilterCount > 0 && (
                    <span className="absolute -end-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-700 px-1 text-[11px] font-bold text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
              )}
            </div>

            <nav
              aria-label={copy.categoriesTitle}
              className="tawla-no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-1"
            >
              {visibleCategories.map((category, index) => {
                const active =
                  activeCategory === null ? index === 0 : activeCategory === category.id;
                return (
                  <a
                    key={category.id}
                    href={`#cat-${category.id}`}
                    aria-current={active ? "true" : undefined}
                    className={`flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold transition ${
                      active ? "bg-ink text-white" : "bg-cream-100 text-ink-soft hover:bg-cream-200"
                    }`}
                  >
                    {category.name}
                  </a>
                );
              })}
            </nav>
          </div>

          {filtersOpen && (
          <section
            id="menu-filters"
            aria-labelledby="filters-heading"
            className="tawla-card mt-4 p-4 animate-fade-up"
          >
            <h2 id="filters-heading" className="text-sm font-bold">
              {copy.filtersTitle}
            </h2>
            <p className="mt-0.5 text-xs text-ink-soft">{copy.filtersHint}</p>

            {allergens.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {allergens.map((allergen) => {
                  const active = selectedAllergens.has(allergen.code);
                  return (
                    <button
                      key={allergen.code}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setSelectedAllergens((current) => {
                          const next = new Set(current);
                          if (next.has(allergen.code)) next.delete(allergen.code);
                          else next.add(allergen.code);
                          return next;
                        })
                      }
                      className={`min-h-10 rounded-full border px-3 text-xs font-semibold transition ${
                        active
                          ? "border-amber-600 bg-amber-100 text-amber-900"
                          : "border-cream-200 bg-white text-ink-soft hover:border-amber-300"
                      }`}
                    >
                      {active ? "✓ " : ""}
                      {allergen.name}
                    </button>
                  );
                })}
              </div>
            )}

            {diets.length > 0 && (
              <>
                <p className="mt-3 text-xs font-semibold text-ink-soft">{copy.dietsTitle}</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {diets.map((diet) => {
                    const active = selectedDiets.has(diet.code);
                    return (
                      <button
                        key={diet.code}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setSelectedDiets((current) => {
                            const next = new Set(current);
                            if (next.has(diet.code)) next.delete(diet.code);
                            else next.add(diet.code);
                            return next;
                          })
                        }
                        className={`min-h-10 rounded-full border px-3 text-xs font-semibold transition ${
                          active
                            ? "border-emerald-600 bg-emerald-100 text-emerald-900"
                            : "border-cream-200 bg-white text-ink-soft hover:border-emerald-300"
                        }`}
                      >
                        {active ? "✓ " : ""}
                        {diet.name}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            <p className="mt-2.5 text-[11px] font-semibold text-amber-900">
              {copy.allergenWarning}
            </p>
          </section>
          )}

          <div className="mt-6 space-y-8">
            {visibleCategories.length === 0 && (
              <p className="rounded-2xl border border-dashed border-cream-200 bg-white p-6 text-center text-sm text-ink-soft">
                {copy.noResult}
              </p>
            )}
            {visibleCategories.map((category) => (
              <section key={category.id} id={`cat-${category.id}`} className="scroll-mt-32">
                <h2 className="mb-3 text-xl font-bold tracking-tight">{category.name}</h2>
                <ul className="space-y-3">
                  {category.items.map((item) => {
                    const quantity = cart[item.id] ?? 0;
                    const unavailable = unavailableIds.has(item.id);
                    return (
                      <li
                        key={item.id}
                        className={`tawla-card flex gap-3 overflow-hidden p-3 transition hover:shadow-lift ${
                          unavailable ? "opacity-70" : ""
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => openDish(item)}
                          aria-label={`${copy.viewDish} : ${item.name}`}
                          className="shrink-0 self-start"
                        >
                          <DishImage
                            alt={item.name}
                            variants={item.imageVariants}
                            blur={item.imageBlur}
                            className="w-24 sm:w-32"
                          />
                        </button>
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => openDish(item)}
                            className="block text-start text-base font-semibold leading-snug"
                          >
                            {item.name}
                            {unavailable && (
                              <span className="tawla-chip ms-2 bg-amber-100 align-middle text-amber-900">
                                {copy.unavailable}
                              </span>
                            )}
                          </button>
                          {item.description && (
                            <p className="mt-1 line-clamp-2 text-xs leading-5 text-ink-soft">
                              {item.description}
                            </p>
                          )}
                          {item.dietaryTags.length > 0 && (
                            <ul className="mt-1.5 flex flex-wrap gap-1">
                              {item.dietaryTags.map((tag) => (
                                <li
                                  key={tag.id}
                                  className={`tawla-chip ${
                                    tag.kind === "allergen"
                                      ? "bg-amber-50 text-amber-900"
                                      : "bg-emerald-50 text-emerald-900"
                                  }`}
                                >
                                  {tag.kind === "allergen"
                                    ? copy.contains(tag.name)
                                    : copy.suitable(tag.name)}
                                </li>
                              ))}
                            </ul>
                          )}
                          <div className="mt-3 flex items-center justify-between gap-2">
                            <span className="whitespace-nowrap font-bold text-brand-800">
                              {formatPrice(item.price, currency)}
                            </span>
                            {quantity > 0 ? (
                              <div className="flex items-center gap-1 rounded-full bg-brand-50 p-0.5">
                                <button
                                  type="button"
                                  aria-label={`${copy.remove} ${item.name}`}
                                  onClick={() => changeQuantity(item.id, -1)}
                                  className="h-11 w-11 rounded-full bg-white text-lg font-bold text-brand-800 shadow-sm"
                                >
                                  −
                                </button>
                                <span key={quantity} className="w-7 text-center font-bold animate-pop">
                                  {quantity}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`${copy.add} ${item.name}`}
                                  onClick={() => changeQuantity(item.id, 1)}
                                  disabled={unavailable || quantity >= 20}
                                  className="h-11 w-11 rounded-full bg-brand-700 text-lg font-bold text-white disabled:opacity-40"
                                >
                                  +
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                aria-label={`${copy.add} ${item.name}`}
                                onClick={() => changeQuantity(item.id, 1)}
                                disabled={unavailable}
                                className="tawla-btn tawla-btn-primary rounded-full px-5"
                              >
                                {copy.add}
                              </button>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>

          {hasActiveFilter && visibleCategories.length === 0 && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSelectedAllergens(new Set());
                setSelectedDiets(new Set());
              }}
              className="tawla-btn tawla-btn-secondary mt-3 w-full"
            >
              {copy.clearSearch}
            </button>
          )}

          <div className="mt-10 flex flex-wrap justify-center gap-2" aria-label={copy.tools} role="group">
            <button
              type="button"
              onClick={toggleSimple}
              aria-pressed={simple}
              className={`tawla-btn text-xs ${
                simple ? "border border-brand-700 bg-brand-50 text-brand-900" : "tawla-btn-secondary"
              }`}
            >
              {simple ? copy.simpleOn : copy.simpleMode}
            </button>
            <a
              href={`/t/${token}/menu-papier?lang=${lang}`}
              className="tawla-btn tawla-btn-secondary text-xs"
            >
              {copy.paperMenu}
            </a>
          </div>

          {itemCount > 0 && (
            <div className="fixed inset-x-0 bottom-0 z-20 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] animate-slide-up">
              <button
                type="button"
                onClick={() => setStep("review")}
                className="mx-auto flex min-h-14 w-full max-w-2xl items-center gap-3 rounded-2xl bg-ink px-4 text-white shadow-lift transition active:scale-[0.99]"
              >
                <span
                  key={itemCount}
                  aria-hidden="true"
                  className="flex h-8 min-w-8 items-center justify-center rounded-full bg-brand-500 px-2 text-sm font-bold animate-pop"
                >
                  {itemCount}
                </span>
                <span className="flex-1 text-start text-base font-semibold">
                  {copy.cart}
                  <span className="sr-only"> ({copy.items(itemCount)})</span>
                </span>
                <span className="text-base font-bold">{formatPrice(total, currency)}</span>
              </button>
            </div>
          )}
        </>
      )}

      {selectedDish && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4 animate-fade-in"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedDish(null);
          }}
        >
          <div
            ref={dishDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="dish-dialog-title"
            tabIndex={-1}
            className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white shadow-xl outline-none sm:rounded-3xl animate-slide-up"
          >
            <div className="relative">
              <DishImage
                alt={selectedDish.name}
                variants={selectedDish.imageVariants}
                blur={selectedDish.imageBlur}
                className="w-full"
              />
              <button
                type="button"
                onClick={() => setSelectedDish(null)}
                aria-label={copy.close}
                className="absolute end-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-lg font-bold text-ink shadow-card hover:bg-cream-100"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 id="dish-dialog-title" className="text-xl font-bold leading-tight">
                  {selectedDish.name}
                </h2>
                <span className="shrink-0 text-lg font-bold text-brand-800">
                  {formatPrice(selectedDish.price, currency)}
                </span>
              </div>
              {selectedDish.description && (
                <p className="text-sm leading-6 text-ink-soft">{selectedDish.description}</p>
              )}
              {selectedDish.dietaryTags.length > 0 && (
                <ul className="flex flex-wrap gap-1.5">
                  {selectedDish.dietaryTags.map((tag) => (
                    <li
                      key={tag.id}
                      className={`tawla-chip ${
                        tag.kind === "allergen"
                          ? "bg-amber-50 text-amber-900"
                          : "bg-emerald-50 text-emerald-900"
                      }`}
                    >
                      {tag.kind === "allergen"
                        ? copy.contains(tag.name)
                        : copy.suitable(tag.name)}
                    </li>
                  ))}
                </ul>
              )}
              {selectedDishUnavailable ? (
                <p className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">
                  {copy.unavailable}
                </p>
              ) : (
                <div className="flex items-center justify-between gap-3 border-t border-cream-200 pt-4">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`${copy.remove} ${selectedDish.name}`}
                      onClick={() => setDraftQuantity((current) => current - 1)}
                      disabled={draftQuantity <= (selectedDishInCart ? 0 : 1)}
                      className="h-12 w-12 rounded-full border border-cream-200 bg-white text-xl font-bold disabled:opacity-40"
                    >
                      −
                    </button>
                    <span aria-live="polite" className="w-8 text-center text-lg font-bold">
                      {draftQuantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`${copy.add} ${selectedDish.name}`}
                      onClick={() => setDraftQuantity((current) => current + 1)}
                      disabled={draftQuantity >= 20}
                      className="h-12 w-12 rounded-full border border-cream-200 bg-white text-xl font-bold disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => confirmDish(selectedDish)}
                    className="tawla-btn tawla-btn-primary min-h-12 flex-1 flex-wrap gap-x-2 gap-y-0"
                  >
                    <span>{selectedDishInCart ? copy.updateCart : copy.addToCart}</span>
                    <span>{formatPrice(selectedDish.price * draftQuantity, currency)}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {guideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="guide-title"
            className="tawla-card w-full max-w-sm p-5 animate-fade-up"
          >
            <h2 id="guide-title" className="text-xl font-bold">
              {copy.guideTitle}
            </h2>
            <ol className="mt-3 space-y-2 text-sm">
              {copy.guideSteps.map((text, index) => (
                <li key={text} className="flex gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-700 text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  <span>{text}</span>
                </li>
              ))}
            </ol>
            <button
              type="button"
              onClick={() => {
                setGuideOpen(false);
                try {
                  window.localStorage.setItem("tawla:guide", "1");
                } catch {
                  // Best effort only.
                }
              }}
              className="tawla-btn tawla-btn-primary mt-5 min-h-12 w-full"
            >
              {copy.guideStart}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="pointer-events-none absolute inset-y-0 start-3 my-auto h-5 w-5 text-ink-soft"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <circle cx="9" cy="9" r="5.5" />
      <path d="m13.5 13.5 3.5 3.5" />
    </svg>
  );
}

function FilterIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="M3 6h14M6 10h8M8.5 14h3" />
    </svg>
  );
}
