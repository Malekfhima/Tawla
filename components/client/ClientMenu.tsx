"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Language, MenuView, OrderStatus, TrackingItemView } from "@/types/app";
import { OrderRating } from "@/components/client/OrderRating";
import { ServiceRequestButtons } from "@/components/client/ServiceRequestButtons";

interface Copy {
  yourName: string;
  namePlaceholder: string;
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
  backToMenu: string;
  orderSent: string;
  orderLabel: string;
  liveStatus: string;
  status: Record<OrderStatus, string>;
  dishes: string;
  dishReady: string;
  dishPending: string;
  unavailable: string;
  items: (count: number) => string;
  nameRequired: string;
  genericError: string;
  retry: string;
  table: string;
}

const COPY: Record<Language, Copy> = {
  fr: {
    yourName: "Votre prénom",
    namePlaceholder: "Ex. Amira",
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
    backToMenu: "Commander autre chose",
    orderSent: "Commande envoyée en cuisine",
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
    unavailable: "Indisponible",
    items: (count) => `${count} article${count > 1 ? "s" : ""}`,
    nameRequired: "Indiquez votre prénom (1 à 40 caractères).",
    genericError: "Envoi impossible. Vérifiez votre connexion puis réessayez.",
    retry: "Réessayer",
    table: "Table",
  },
  ar: {
    yourName: "اسمك",
    namePlaceholder: "مثال: أميرة",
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
    backToMenu: "طلب شيء آخر",
    orderSent: "تم إرسال الطلب إلى المطبخ",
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
    unavailable: "غير متوفر",
    items: (count) => `${count} عناصر`,
    nameRequired: "أدخل اسمك (من 1 إلى 40 حرفاً).",
    genericError: "تعذر الإرسال. تحقق من اتصالك ثم أعد المحاولة.",
    retry: "إعادة المحاولة",
    table: "طاولة",
  },
  en: {
    yourName: "Your first name",
    namePlaceholder: "e.g. Amira",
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
    backToMenu: "Order something else",
    orderSent: "Order sent to the kitchen",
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
    unavailable: "Unavailable",
    items: (count) => `${count} item${count > 1 ? "s" : ""}`,
    nameRequired: "Enter your first name (1 to 40 characters).",
    genericError: "Could not send. Check your connection and try again.",
    retry: "Retry",
    table: "Table",
  },
};

const STATUS_ORDER: OrderStatus[] = ["new", "preparing", "ready", "served"];

function formatPrice(value: number, currency: string): string {
  return `${value.toFixed(2)} ${currency}`;
}

interface ClientMenuProps {
  menu: MenuView;
  token: string;
}

export function ClientMenu({ menu, token }: ClientMenuProps) {
  const lang = menu.language;
  const copy = COPY[lang];
  const [cart, setCart] = useState<Record<string, number>>({});
  const [person, setPerson] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [status, setStatus] = useState<OrderStatus | null>(null);
  const [trackingItems, setTrackingItems] = useState<TrackingItemView[]>([]);
  const [statusError, setStatusError] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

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
        .filter((line): line is { item: (typeof flatItems)[number]; quantity: number } => line !== null),
    [cart, flatItems],
  );

  const total = cartLines.reduce((sum, line) => sum + line.item.price * line.quantity, 0);
  const itemCount = cartLines.reduce((sum, line) => sum + line.quantity, 0);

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
        const data = (await response.json()) as
          | { status: OrderStatus; items?: TrackingItemView[] }
          | { error: { messages?: Record<string, string> } };

        if (cancelled) return;

        if (response.ok && "status" in data) {
          setStatus(data.status);
          setTrackingItems(data.items ?? []);
          setStatusError(false);
          if (data.status !== "served" && data.status !== "cancelled") {
            timer = setTimeout(poll, 5000);
          }
          return;
        }

        if (response.status === 429) {
          timer = setTimeout(poll, 15000);
          return;
        }

        setStatusError(true);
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

  function changeQuantity(itemId: string, delta: number): void {
    setCart((current) => {
      const next = { ...current };
      const quantity = Math.min(20, Math.max(0, (next[itemId] ?? 0) + delta));
      if (quantity === 0) {
        delete next[itemId];
      } else {
        next[itemId] = quantity;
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          person: trimmedPerson,
          note: note.trim() === "" ? undefined : note.trim(),
          items: cartLines.map((line) => ({
            menu_item_id: line.item.id,
            quantity: line.quantity,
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
      setStatus("new");
      setTrackingItems([]);
      setStatusError(false);
      setCart({});
      setNote("");
    } catch {
      setError(copy.genericError);
    } finally {
      setSubmitting(false);
    }
  }

  function resetOrder(): void {
    setOrderId(null);
    setStatus(null);
    setTrackingItems([]);
    setStatusError(false);
  }

  return (
    <main
      dir={lang === "ar" ? "rtl" : "ltr"}
      className="mx-auto min-h-dvh w-full max-w-2xl px-4 pb-32 pt-6"
    >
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

      {orderId ? (
        <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-stone-500">
            {copy.orderLabel} #{orderId.slice(0, 8)}
          </p>
          <h2 className="mt-1 text-xl font-bold text-emerald-700">{copy.orderSent}</h2>

          {status ? (
            <p className="mt-5 text-lg font-semibold">{copy.status[status]}</p>
          ) : (
            <p className="mt-5 text-stone-500">…</p>
          )}

          <ol className="mt-5 space-y-3">
            {STATUS_ORDER.map((step, index) => {
              const currentIndex = status ? STATUS_ORDER.indexOf(status) : -1;
              const done = currentIndex >= index;
              return (
                <li key={step} className="flex items-center gap-3 text-sm">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full border font-bold ${
                      done
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-stone-300 text-stone-400"
                    }`}
                  >
                    {index + 1}
                  </span>
                  <span className={done ? "font-semibold" : "text-stone-500"}>
                    {copy.status[step]}
                  </span>
                </li>
              );
            })}
          </ol>

          {trackingItems.length > 0 && status !== "cancelled" && (
            <div className="mt-6 rounded-xl border border-stone-200 p-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-stone-500">
                {copy.dishes}
              </p>
              <ul className="mt-2 divide-y divide-stone-100 text-sm">
                {trackingItems.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2 py-2">
                    <span className={item.ready ? "text-stone-400 line-through" : ""}>
                      {item.quantity} × {item.name}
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

          {status === "cancelled" && (
            <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
              {copy.status.cancelled}
            </p>
          )}

          {statusError && (
            <p className="mt-4 text-sm text-amber-700">{copy.retry}</p>
          )}

          {status === "served" && <OrderRating orderId={orderId} language={lang} />}

          <button
            type="button"
            onClick={resetOrder}
            className="mt-6 w-full rounded-lg border border-stone-300 px-4 py-3 font-semibold hover:bg-stone-100"
          >
            {copy.backToMenu}
          </button>
        </section>
      ) : (
        <>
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
                        {item.imageUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.imageUrl}
                            alt=""
                            loading="lazy"
                            className="h-20 w-20 shrink-0 rounded-lg object-cover"
                          />
                        )}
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
                                    aria-label={copy.remove}
                                    onClick={() => changeQuantity(item.id, -1)}
                                    className="h-8 w-8 rounded-full border border-stone-300 font-bold"
                                  >
                                    −
                                  </button>
                                  <span className="w-5 text-center font-semibold">{quantity}</span>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => changeQuantity(item.id, 1)}
                                className="h-8 rounded-full bg-brand-700 px-3 text-xs font-semibold text-white"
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

          <form onSubmit={submitOrder} className="mt-10 space-y-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{copy.cart}</h2>
              <span className="text-xs text-stone-500">{copy.items(itemCount)}</span>
            </div>

            {cartLines.length === 0 ? (
              <p className="text-sm text-stone-500">{copy.emptyCart}</p>
            ) : (
              <ul className="divide-y divide-stone-100 text-sm">
                {cartLines.map((line) => (
                  <li key={line.item.id} className="flex justify-between gap-3 py-2">
                    <span>
                      {line.quantity} × {line.item.name}
                    </span>
                    <span className="font-semibold">
                      {formatPrice(line.item.price * line.quantity, menu.restaurant.currency)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex items-center justify-between border-t border-stone-200 pt-3 text-base font-bold">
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
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-normal"
              />
            </label>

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

            <button
              type="submit"
              disabled={submitting || cartLines.length === 0}
              className="w-full rounded-lg bg-brand-700 px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? copy.sending : copy.send}
            </button>
            <p className="text-center text-[11px] text-stone-400">
              {formatPrice(total, menu.restaurant.currency)} · {copy.items(itemCount)}
            </p>
          </form>
        </>
      )}
    </main>
  );
}
