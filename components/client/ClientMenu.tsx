"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type {
  Language,
  MenuView,
  OrderStatus,
  OrderTrackingView,
} from "@/types/app";
import { DishImage } from "@/components/client/DishImage";
import { OrderRating } from "@/components/client/OrderRating";
import { ServiceRequestButtons } from "@/components/client/ServiceRequestButtons";
import { TableOrders } from "@/components/client/TableOrders";

type Step = "menu" | "review" | "tracking";

interface Copy {
  yourName: string;
  namePlaceholder: string;
  privacy: string;
  menu: string;
  cart: string;
  emptyCart: string;
  note: string;
  notePlaceholder: string;
  total: string;
  send: string;
  sending: string;
  add: string;
  remove: string;
  modify: string;
  reviewTitle: string;
  reviewHint: string;
  backToMenu: string;
  orderSent: string;
  orderLabel: string;
  liveStatus: string;
  status: Record<OrderStatus, string>;
  dishes: string;
  dishReady: string;
  dishPending: string;
  sharedDish: string;
  forTable: string;
  sharedHint: string;
  unavailable: string;
  items: (count: number) => string;
  nameRequired: string;
  genericError: string;
  retry: string;
  table: string;
  eta: (minutes: number) => string;
  readyAnnouncement: string;
  cancelOrder: string;
  cancelling: string;
  cancelHint: string;
  cancelledByYou: string;
  offline: string;
}

const COPY: Record<Language, Copy> = {
  fr: {
    yourName: "Votre prénom",
    namePlaceholder: "Ex. Amira",
    privacy: "Nous gardons seulement votre prénom pour la commande.",
    menu: "La carte",
    cart: "Votre panier",
    emptyCart: "Ajoutez des plats depuis la carte.",
    note: "Remarque pour la cuisine (optionnel)",
    notePlaceholder: "Sans oignons, pain bien grillé…",
    total: "Total",
    send: "Envoyer la commande",
    sending: "Envoi…",
    add: "Ajouter",
    remove: "Retirer",
    modify: "Modifier",
    reviewTitle: "Vérifiez votre commande",
    reviewHint: "Rien n'est encore envoyé. Vous pouvez revenir en arrière.",
    backToMenu: "Commander autre chose",
    orderSent: "Commande reçue",
    orderLabel: "Commande",
    liveStatus: "Suivi en direct",
    status: {
      new: "Reçue en cuisine",
      preparing: "En préparation",
      ready: "Prête à servir",
      served: "Servie",
      cancelled: "Annulée",
    },
    dishes: "Vos plats",
    dishReady: "Prête",
    dishPending: "En préparation",
    sharedDish: "Pour la table",
    forTable: "Pour la table",
    sharedHint: "Les plats « pour la table » sont partagés avec vos voisins.",
    unavailable: "Indisponible",
    items: (count) => `${count} article${count > 1 ? "s" : ""}`,
    nameRequired: "Indiquez votre prénom (1 à 40 caractères).",
    genericError: "Envoi impossible. Vérifiez votre connexion puis réessayez.",
    retry: "Réessayer",
    table: "Table",
    eta: (minutes) => `Prêt dans environ ${minutes} min`,
    readyAnnouncement: "Votre commande est prête, un serveur l'apporte.",
    cancelOrder: "Annuler ma commande",
    cancelling: "Annulation…",
    cancelHint: "Possible tant que la cuisine ne l'a pas commencée.",
    cancelledByYou: "Vous avez annulé cette commande.",
    offline: "Connexion perdue. Nous réessayons automatiquement.",
  },
  ar: {
    yourName: "اسمك",
    namePlaceholder: "مثال: أميرة",
    privacy: "نحتفظ باسمك فقط من أجل الطلب.",
    menu: "القائمة",
    cart: "سلتك",
    emptyCart: "أضف أطباقاً من القائمة.",
    note: "ملاحظة للمطبخ (اختياري)",
    notePlaceholder: "بدون بصل، خبز محمص…",
    total: "المجموع",
    send: "إرسال الطلب",
    sending: "جارٍ الإرسال…",
    add: "إضافة",
    remove: "حذف",
    modify: "تعديل",
    reviewTitle: "راجع طلبك",
    reviewHint: "لم يتم الإرسال بعد. يمكنك الرجوع.",
    backToMenu: "طلب شيء آخر",
    orderSent: "تم استلام الطلب",
    orderLabel: "طلب",
    liveStatus: "المتابعة المباشرة",
    status: {
      new: "تم الاستلام في المطبخ",
      preparing: "قيد التحضير",
      ready: "جاهز للتقديم",
      served: "تم التقديم",
      cancelled: "ملغى",
    },
    dishes: "أطباقك",
    dishReady: "جاهز",
    dishPending: "قيد التحضير",
    sharedDish: "للطاولة",
    forTable: "للطاولة",
    sharedHint: "الأطباق «للطاولة» تُشارك مع رفاقك.",
    unavailable: "غير متوفر",
    items: (count) => `${count} عناصر`,
    nameRequired: "أدخل اسمك (من 1 إلى 40 حرفاً).",
    genericError: "تعذر الإرسال. تحقق من اتصالك ثم أعد المحاولة.",
    retry: "إعادة المحاولة",
    table: "طاولة",
    eta: (minutes) => `جاهز خلال حوالي ${minutes} دقيقة`,
    readyAnnouncement: "طلبك جاهز، سيجلبه النادل.",
    cancelOrder: "إلغاء طلبي",
    cancelling: "جارٍ الإلغاء…",
    cancelHint: "ممكن ما دام المطبخ لم يبدأ التحضير.",
    cancelledByYou: "لقد ألغيت هذا الطلب.",
    offline: "انقطع الاتصال. سنعيد المحاولة تلقائياً.",
  },
  en: {
    yourName: "Your first name",
    namePlaceholder: "e.g. Amira",
    privacy: "We only keep your first name for the order.",
    menu: "Menu",
    cart: "Your cart",
    emptyCart: "Add dishes from the menu.",
    note: "Kitchen note (optional)",
    notePlaceholder: "No onions, extra toasted bread…",
    total: "Total",
    send: "Send order",
    sending: "Sending…",
    add: "Add",
    remove: "Remove",
    modify: "Edit",
    reviewTitle: "Check your order",
    reviewHint: "Nothing has been sent yet. You can go back.",
    backToMenu: "Order something else",
    orderSent: "Order received",
    orderLabel: "Order",
    liveStatus: "Live status",
    status: {
      new: "Received in kitchen",
      preparing: "Preparing",
      ready: "Ready to serve",
      served: "Served",
      cancelled: "Cancelled",
    },
    dishes: "Your dishes",
    dishReady: "Ready",
    dishPending: "Preparing",
    sharedDish: "For the table",
    forTable: "For the table",
    sharedHint: "“For the table” dishes are shared with your neighbours.",
    unavailable: "Unavailable",
    items: (count) => `${count} item${count > 1 ? "s" : ""}`,
    nameRequired: "Enter your first name (1 to 40 characters).",
    genericError: "Could not send. Check your connection and try again.",
    retry: "Retry",
    table: "Table",
    eta: (minutes) => `Ready in about ${minutes} min`,
    readyAnnouncement: "Your order is ready, a waiter is bringing it.",
    cancelOrder: "Cancel my order",
    cancelling: "Cancelling…",
    cancelHint: "Possible until the kitchen starts it.",
    cancelledByYou: "You cancelled this order.",
    offline: "Connection lost. Retrying automatically.",
  },
};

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
  const copy = COPY[lang];
  const [step, setStep] = useState<Step>("menu");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [shared, setShared] = useState<Set<string>>(() => new Set());
  const [person, setPerson] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [tracking, setTracking] = useState<OrderTrackingView | null>(null);
  const [statusError, setStatusError] = useState(false);
  const [readyAnnounced, setReadyAnnounced] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const restoredRef = useRef(false);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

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

  const flatItems = useMemo(
    () => menu.categories.flatMap((category) => category.items),
    [menu.categories],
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

    setSubmitting(true);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept-Language": lang },
        body: JSON.stringify({
          token,
          person: trimmedPerson,
          note: note.trim() === "" ? undefined : note.trim(),
          items: cartLines.map((line) => ({
            menu_item_id: line.item.id,
            quantity: line.quantity,
            shared: shared.has(line.item.id),
          })),
        }),
      });

      const data = (await response.json()) as
        | { orderId: string }
        | { error: { messages?: Record<string, string> } };

      if (!response.ok || !("orderId" in data)) {
        const message =
          "error" in data ? data.error.messages?.[lang] ?? copy.genericError : copy.genericError;
        setError(message);
        return;
      }

      setOrderId(data.orderId);
      setStep("tracking");
      setTracking(null);
      setStatusError(false);
      setReadyAnnounced(false);

      try {
        window.localStorage.setItem(orderKey(token), data.orderId);
        window.localStorage.removeItem(cartKey(token));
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

      setTracking((current) =>
        current ? { ...current, status: "cancelled" } : current,
      );
      setReadyAnnounced(false);
    } catch {
      setError(copy.genericError);
    } finally {
      setCancelling(false);
    }
  }

  function resetOrder(): void {
    setOrderId(null);
    setTracking(null);
    setStatusError(false);
    setReadyAnnounced(false);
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

  return (
    <main dir={lang === "ar" ? "rtl" : "ltr"} className="mx-auto min-h-dvh w-full max-w-2xl px-4 pb-32 pt-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">
            {menu.restaurant.name}
          </p>
          <h1 className="text-2xl font-bold">
            {copy.table} {menu.table.number}
          </h1>
        </div>
        <nav aria-label="Language" className="flex gap-1 rounded-lg bg-stone-200 p-1">
          {(["fr", "ar", "en"] as const).map((code) => (
            <Link
              key={code}
              href={`/t/${token}?lang=${code}`}
              className={`rounded-md px-3 py-1 text-xs font-semibold uppercase ${
                code === lang ? "bg-white shadow-sm" : "text-stone-600"
              }`}
            >
              {code}
            </Link>
          ))}
        </nav>
      </header>

      <ServiceRequestButtons token={token} language={lang} />

      {orderCode && step === "tracking" ? (
        <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-stone-500">
            {copy.orderLabel} {orderCode}
          </p>
          <h2 className="mt-1 text-2xl font-bold text-emerald-700">
            {status === "cancelled" ? copy.status.cancelled : copy.orderSent}
          </h2>

          {status && status !== "cancelled" && (
            <p role="status" aria-live="polite" className="mt-4 text-lg font-semibold">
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

          {status !== "cancelled" && (
            <p className="mt-1 text-sm text-stone-600">
              {copy.eta(tracking?.etaMinutes ?? 12)}
            </p>
          )}

          <ol className="mt-5 space-y-3">
            {STATUS_ORDER.map((stepName, index) => {
              const done = currentIndex >= index;
              return (
                <li key={stepName} className="flex items-center gap-3 text-sm">
                  <span
                    aria-hidden="true"
                    className={`flex h-7 w-7 items-center justify-center rounded-full border font-bold ${
                      done
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-stone-300 text-stone-400"
                    }`}
                  >
                    {index + 1}
                  </span>
                  <span className={done ? "font-semibold" : "text-stone-500"}>
                    {copy.status[stepName]}
                  </span>
                </li>
              );
            })}
          </ol>

          {tracking && tracking.items.length > 0 && status !== "cancelled" && (
            <div className="mt-6 rounded-xl border border-stone-200 p-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-stone-500">
                {copy.dishes}
              </p>
              <ul className="mt-2 divide-y divide-stone-100 text-sm">
                {tracking.items.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2 py-2">
                    <span className={item.ready ? "text-stone-400 line-through" : ""}>
                      {item.quantity} × {item.name}
                      {item.shared && (
                        <span className="ms-2 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-800">
                          {copy.sharedDish}
                        </span>
                      )}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        item.ready
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-stone-100 text-stone-500"
                      }`}
                    >
                      {item.ready ? `✓ ${copy.dishReady}` : copy.dishPending}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tracking && (
            <div className="mt-4 flex items-center justify-between border-t border-stone-200 pt-3 text-base font-bold">
              <span>{copy.total}</span>
              <span>{formatPrice(tracking.total, menu.restaurant.currency)}</span>
            </div>
          )}

          {status === "cancelled" && (
            <p className="mt-4 rounded-lg bg-stone-100 p-3 text-sm text-stone-700">
              {copy.cancelledByYou}
            </p>
          )}

          {status === "new" && (
            <div className="mt-4">
              <button
                type="button"
                onClick={() => void cancelOrder()}
                disabled={cancelling}
                className="min-h-11 w-full rounded-lg border border-stone-300 px-4 text-sm font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-60"
              >
                {cancelling ? copy.cancelling : copy.cancelOrder}
              </button>
              <p className="mt-1 text-center text-[11px] text-stone-500">{copy.cancelHint}</p>
            </div>
          )}

          {statusError && (
            <p role="alert" className="mt-4 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">
              {copy.offline}
            </p>
          )}

          {error && (
            <p role="alert" className="mt-3 rounded-lg bg-red-50 p-2 text-sm text-red-800">
              {error}
            </p>
          )}

          {status === "served" && orderId && <OrderRating orderId={orderId} language={lang} />}

          <button
            type="button"
            onClick={resetOrder}
            className="mt-6 min-h-11 w-full rounded-lg border border-stone-300 px-4 py-3 font-semibold hover:bg-stone-100"
          >
            {copy.backToMenu}
          </button>
        </section>
      ) : step === "review" ? (
        <form
          onSubmit={submitOrder}
          className="mt-6 space-y-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
        >
          <div>
            <h2 className="text-xl font-bold">{copy.reviewTitle}</h2>
            <p className="text-xs text-stone-500">{copy.reviewHint}</p>
          </div>

          <ul className="divide-y divide-stone-100 text-sm">
            {cartLines.map((line) => (
              <li key={line.item.id} className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-semibold">
                    {line.item.name}
                    <span className="mt-0.5 block text-xs font-normal text-stone-500">
                      {formatPrice(line.item.price, menu.restaurant.currency)} × {line.quantity}
                    </span>
                  </span>
                  <span className="font-bold">
                    {formatPrice(line.item.price * line.quantity, menu.restaurant.currency)}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`${copy.remove} ${line.item.name}`}
                      onClick={() => changeQuantity(line.item.id, -1)}
                      className="h-11 w-11 rounded-full border border-stone-300 text-lg font-bold hover:bg-stone-100"
                    >
                      −
                    </button>
                    <span className="w-8 text-center font-semibold">{line.quantity}</span>
                    <button
                      type="button"
                      aria-label={`${copy.add} ${line.item.name}`}
                      onClick={() => changeQuantity(line.item.id, 1)}
                      className="h-11 w-11 rounded-full border border-stone-300 text-lg font-bold hover:bg-stone-100"
                    >
                      +
                    </button>
                  </div>
                  <label className="ms-auto flex min-h-11 items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={shared.has(line.item.id)}
                      onChange={() => toggleShared(line.item.id)}
                      className="h-5 w-5 rounded border-stone-300"
                    />
                    {copy.forTable}
                  </label>
                </div>
              </li>
            ))}
          </ul>

          <p className="text-xs text-stone-500">{copy.sharedHint}</p>

          <div className="flex items-center justify-between border-t border-stone-200 pt-3 text-lg font-bold">
            <span>{copy.total}</span>
            <span>{formatPrice(total, menu.restaurant.currency)}</span>
          </div>

          <label className="block text-sm font-semibold">
            {copy.yourName}
            <input
              value={person}
              onChange={(event) => setPerson(event.target.value)}
              maxLength={40}
              autoComplete="given-name"
              placeholder={copy.namePlaceholder}
              className="mt-1 min-h-11 w-full rounded-lg border border-stone-300 px-3 py-2 font-normal"
            />
          </label>
          <p className="-mt-2 text-[11px] text-stone-500">{copy.privacy}</p>

          <label className="block text-sm font-semibold">
            {copy.note}
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={200}
              rows={2}
              placeholder={copy.notePlaceholder}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-normal"
            />
          </label>

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <button
              type="submit"
              disabled={submitting || cartLines.length === 0}
              className="min-h-12 flex-1 rounded-lg bg-brand-700 px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? copy.sending : error ? copy.retry : copy.send}
            </button>
            <button
              type="button"
              onClick={() => setStep("menu")}
              className="min-h-12 rounded-lg border border-stone-300 px-4 py-3 font-semibold hover:bg-stone-100"
            >
              {copy.modify}
            </button>
          </div>
        </form>
      ) : (
        <>
          <TableOrders token={token} language={lang} currency={menu.restaurant.currency} />

          <div className="mt-6 space-y-8">
            {menu.categories.map((category) => (
              <section key={category.id}>
                <h2 className="mb-3 text-lg font-bold">{category.name}</h2>
                <ul className="space-y-3">
                  {category.items.map((item) => {
                    const quantity = cart[item.id] ?? 0;
                    return (
                      <li
                        key={item.id}
                        className="flex gap-3 rounded-xl border border-stone-200 bg-white p-3"
                      >
                        <DishImage
                          alt={item.name}
                          variants={item.imageVariants}
                          blur={item.imageBlur}
                          className="w-24"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold leading-5">{item.name}</p>
                          {item.description && (
                            <p className="mt-1 line-clamp-2 text-xs text-stone-500">
                              {item.description}
                            </p>
                          )}
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <span className="text-sm font-bold">
                              {formatPrice(item.price, menu.restaurant.currency)}
                            </span>
                            <div className="flex items-center gap-2">
                              {quantity > 0 && (
                                <>
                                  <button
                                    type="button"
                                    aria-label={`${copy.remove} ${item.name}`}
                                    onClick={() => changeQuantity(item.id, -1)}
                                    className="h-11 w-11 rounded-full border border-stone-300 font-bold"
                                  >
                                    −
                                  </button>
                                  <span className="w-5 text-center font-semibold">{quantity}</span>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => changeQuantity(item.id, 1)}
                                className="min-h-11 rounded-full bg-brand-700 px-4 text-xs font-semibold text-white"
                              >
                                {copy.add}
                              </button>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>

          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white/95 px-4 py-3 backdrop-blur">
            <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
              <div>
                <p className="text-xs text-stone-500">{copy.items(itemCount)}</p>
                <p className="text-lg font-bold">{formatPrice(total, menu.restaurant.currency)}</p>
              </div>
              <button
                type="button"
                disabled={cartLines.length === 0}
                onClick={() => setStep("review")}
                className="min-h-12 min-w-40 rounded-lg bg-brand-700 px-4 font-semibold text-white disabled:opacity-50"
              >
                {copy.cart} ({itemCount})
              </button>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
