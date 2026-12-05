import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import {
  AdminTab,
  CartItem,
  ClientScreen,
  Dish,
  DishAvailability,
  KitchenView,
  Language,
  Order,
  OrderStatus,
  SpiceLevel,
  TableInfo,
  WaiterCall,
  Workspace,
} from '../types';
import { INITIAL_DISHES, INITIAL_ORDERS, INITIAL_TABLES } from '../data/initialData';

interface TawlaContextValue {
  workspace: Workspace;
  setWorkspace: (w: Workspace) => void;
  clientScreen: ClientScreen;
  setClientScreen: (s: ClientScreen) => void;
  adminTab: AdminTab;
  setAdminTab: (t: AdminTab) => void;
  kitchenView: KitchenView;
  setKitchenView: (v: KitchenView) => void;

  language: Language;
  setLanguage: (l: Language) => void;
  tableNumber: number;
  setTableNumber: (n: number) => void;
  guestName: string;
  setGuestName: (name: string) => void;
  mobileFrameMode: boolean;
  setMobileFrameMode: (v: boolean) => void;

  tables: TableInfo[];
  dishes: Dish[];
  orders: Order[];
  cart: CartItem[];
  cartGeneralNote: string;
  setCartGeneralNote: (note: string) => void;
  selectedDishId: string;
  setSelectedDishId: (id: string) => void;
  activeTrackingOrderId: string;
  setActiveTrackingOrderId: (id: string) => void;

  soundEnabled: boolean;
  setSoundEnabled: (v: boolean) => void;
  newOrderAlert: { orderId: string; tableNumber: number } | null;
  dismissNewOrderAlert: () => void;

  isRestaurantOpen: boolean;
  setIsRestaurantOpen: (v: boolean) => void;
  isOffline: boolean;
  setIsOffline: (v: boolean) => void;
  simulateSendError: boolean;
  setSimulateSendError: (v: boolean) => void;

  waiterCalls: WaiterCall[];
  callWaiter: () => void;
  resolveWaiterCall: (id: string) => void;

  addToCart: (
    dishId: string,
    quantity?: number,
    spiceLevel?: SpiceLevel,
    supplementIds?: string[],
    note?: string
  ) => void;
  quickDecrementDish: (dishId: string) => void;
  updateCartItemQty: (cartItemId: string, delta: number) => void;
  removeCartItem: (cartItemId: string) => void;
  getCartItemUnitPrice: (item: CartItem) => number;
  cartTotal: number;
  cartCount: number;

  placeOrder: () => { ok: boolean; orderId?: string };
  advanceOrderStatus: (orderId: string) => void;
  reopenOrder: (orderId: string) => void;

  setDishAvailability: (dishId: string, availability: DishAvailability) => void;
  moveDishOrder: (dishId: string, direction: 'up' | 'down') => void;
  addDish: (dish: Omit<Dish, 'id' | 'orderCount'>) => void;
  updateDish: (dishId: string, patch: Partial<Dish>) => void;
}

const TawlaContext = createContext<TawlaContextValue | null>(null);

function formatClockTime(date: Date): string {
  return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export const TawlaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [workspace, setWorkspace] = useState<Workspace>('client');
  const [clientScreen, setClientScreen] = useState<ClientScreen>('welcome');
  const [adminTab, setAdminTab] = useState<AdminTab>('dashboard');
  const [kitchenView, setKitchenView] = useState<KitchenView>('board');

  const [language, setLanguage] = useState<Language>('fr');
  const [tableNumber, setTableNumber] = useState<number>(4);
  const [guestName, setGuestName] = useState<string>('Amira');
  const [mobileFrameMode, setMobileFrameMode] = useState<boolean>(true);

  const [tables] = useState<TableInfo[]>(INITIAL_TABLES);
  const [dishes, setDishes] = useState<Dish[]>(INITIAL_DISHES);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);

  const [cart, setCart] = useState<CartItem[]>([
    {
      cartItemId: 'init-1',
      dishId: 'couscous-royal',
      quantity: 1,
      supplementIds: [],
    },
    {
      cartItemId: 'init-2',
      dishId: 'brik-oeuf',
      quantity: 1,
      supplementIds: [],
    },
  ]);
  const [cartGeneralNote, setCartGeneralNote] = useState<string>('');
  const [selectedDishId, setSelectedDishId] = useState<string>('ojja-merguez');
  const [activeTrackingOrderId, setActiveTrackingOrderId] = useState<string>('#T4-08');

  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [newOrderAlert, setNewOrderAlert] = useState<{ orderId: string; tableNumber: number } | null>({
    orderId: '#T7-12',
    tableNumber: 7,
  });

  const [isRestaurantOpen, setIsRestaurantOpen] = useState<boolean>(true);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [simulateSendError, setSimulateSendError] = useState<boolean>(false);
  const [waiterCalls, setWaiterCalls] = useState<WaiterCall[]>([]);

  const orderSeqRef = useRef<number>(13);

  const playChime = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.36);
    } catch {
      // Ignore audio restriction if not triggered by direct gesture
    }
  }, [soundEnabled]);

  const getCartItemUnitPrice = useCallback(
    (item: CartItem): number => {
      const dish = dishes.find((d) => d.id === item.dishId);
      if (!dish) return 0;
      const supTotal = (dish.supplements || [])
        .filter((s) => item.supplementIds.includes(s.id))
        .reduce((acc, s) => acc + s.price, 0);
      return dish.price + supTotal;
    },
    [dishes]
  );

  const cartTotal = cart.reduce((sum, item) => sum + getCartItemUnitPrice(item) * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const addToCart = useCallback(
    (
      dishId: string,
      quantity = 1,
      spiceLevel?: SpiceLevel,
      supplementIds: string[] = [],
      note?: string
    ) => {
      setCart((prev) => {
        const sortedSups = [...supplementIds].sort().join(',');
        const cleanNote = (note || '').trim();
        const existingIndex = prev.findIndex(
          (c) =>
            c.dishId === dishId &&
            c.spiceLevel === spiceLevel &&
            [...c.supplementIds].sort().join(',') === sortedSups &&
            (c.note || '').trim() === cleanNote
        );
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: updated[existingIndex].quantity + quantity,
          };
          return updated;
        }
        return [
          ...prev,
          {
            cartItemId: `ci-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            dishId,
            quantity,
            spiceLevel,
            supplementIds,
            note: cleanNote || undefined,
          },
        ];
      });
    },
    []
  );

  const quickDecrementDish = useCallback((dishId: string) => {
    setCart((prev) => {
      let idx = -1;
      for (let i = prev.length - 1; i >= 0; i--) {
        if (prev[i].dishId === dishId) {
          idx = i;
          break;
        }
      }
      if (idx === -1) return prev;
      const target = prev[idx];
      if (target.quantity <= 1) {
        return prev.filter((_, i) => i !== idx);
      }
      const next = [...prev];
      next[idx] = { ...target, quantity: target.quantity - 1 };
      return next;
    });
  }, []);

  const updateCartItemQty = useCallback((cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.cartItemId === cartItemId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  }, []);

  const removeCartItem = useCallback((cartItemId: string) => {
    setCart((prev) => prev.filter((c) => c.cartItemId !== cartItemId));
  }, []);

  const placeOrder = useCallback((): { ok: boolean; orderId?: string } => {
    if (isOffline || simulateSendError || cart.length === 0) {
      return { ok: false };
    }
    const seq = String(orderSeqRef.current++).padStart(2, '0');
    const orderId = `#T${tableNumber}-${seq}`;
    const now = new Date();
    const items = cart.map((ci) => {
      const dish = dishes.find((d) => d.id === ci.dishId)!;
      const sups = (dish.supplements || []).filter((s) => ci.supplementIds.includes(s.id));
      const unitPrice =
        dish.price + sups.reduce((acc, s) => acc + s.price, 0);
      return {
        dishId: dish.id,
        name: dish.name,
        quantity: ci.quantity,
        unitPrice,
        spiceLevel: ci.spiceLevel,
        supplementsText:
          sups.length > 0
            ? {
                fr: sups.map((s) => s.name.fr).join(', '),
                ar: sups.map((s) => s.name.ar).join('، '),
                en: sups.map((s) => s.name.en).join(', '),
              }
            : undefined,
        note: ci.note,
      };
    });

    const total = items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
    const newOrder: Order = {
      id: orderId,
      tableNumber,
      guestName: guestName.trim() || 'Client',
      status: 'new',
      items,
      generalNote: cartGeneralNote.trim() || undefined,
      total,
      createdAt: Date.now(),
      receivedTimeLabel: formatClockTime(now),
    };

    setOrders((prev) => [newOrder, ...prev]);
    setDishes((prev) =>
      prev.map((d) => {
        const added = items
          .filter((it) => it.dishId === d.id)
          .reduce((acc, it) => acc + it.quantity, 0);
        return added > 0 ? { ...d, orderCount: d.orderCount + added } : d;
      })
    );
    setCart([]);
    setCartGeneralNote('');
    setActiveTrackingOrderId(orderId);
    setNewOrderAlert({ orderId, tableNumber });
    playChime();
    return { ok: true, orderId };
  }, [isOffline, simulateSendError, cart, tableNumber, guestName, cartGeneralNote, dishes, playChime]);

  const advanceOrderStatus = useCallback((orderId: string) => {
    const nextMap: Record<OrderStatus, OrderStatus> = {
      new: 'preparing',
      preparing: 'ready',
      ready: 'served',
      served: 'served',
    };
    const now = new Date();
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const nextStatus = nextMap[o.status];
        const elapsedMin = Math.max(1, Math.round((Date.now() - o.createdAt) / 60000));
        return {
          ...o,
          status: nextStatus,
          readyTimeLabel: nextStatus === 'ready' ? formatClockTime(now) : o.readyTimeLabel,
          servedTimeLabel: nextStatus === 'served' ? formatClockTime(now) : o.servedTimeLabel,
          durationMinutes: nextStatus === 'served' ? elapsedMin : o.durationMinutes,
        };
      })
    );
  }, []);

  const reopenOrder = useCallback((orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'preparing' } : o))
    );
  }, []);

  const setDishAvailability = useCallback((dishId: string, availability: DishAvailability) => {
    setDishes((prev) => prev.map((d) => (d.id === dishId ? { ...d, availability } : d)));
  }, []);

  const moveDishOrder = useCallback((dishId: string, direction: 'up' | 'down') => {
    setDishes((prev) => {
      const idx = prev.findIndex((d) => d.id === dishId);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      return copy;
    });
  }, []);

  const addDish = useCallback((dish: Omit<Dish, 'id' | 'orderCount'>) => {
    const id = `dish-${Date.now()}`;
    setDishes((prev) => [{ ...dish, id, orderCount: 0 }, ...prev]);
  }, []);

  const updateDish = useCallback((dishId: string, patch: Partial<Dish>) => {
    setDishes((prev) => prev.map((d) => (d.id === dishId ? { ...d, ...patch } : d)));
  }, []);

  const callWaiter = useCallback(() => {
    setWaiterCalls((prev) => [
      {
        id: `wc-${Date.now()}`,
        tableNumber,
        guestName: guestName.trim() || 'Client',
        createdAt: Date.now(),
        resolved: false,
      },
      ...prev,
    ]);
    playChime();
  }, [tableNumber, guestName, playChime]);

  const resolveWaiterCall = useCallback((id: string) => {
    setWaiterCalls((prev) => prev.map((w) => (w.id === id ? { ...w, resolved: true } : w)));
  }, []);

  const dismissNewOrderAlert = useCallback(() => setNewOrderAlert(null), []);

  return (
    <TawlaContext.Provider
      value={{
        workspace,
        setWorkspace,
        clientScreen,
        setClientScreen,
        adminTab,
        setAdminTab,
        kitchenView,
        setKitchenView,
        language,
        setLanguage,
        tableNumber,
        setTableNumber,
        guestName,
        setGuestName,
        mobileFrameMode,
        setMobileFrameMode,
        tables,
        dishes,
        orders,
        cart,
        cartGeneralNote,
        setCartGeneralNote,
        selectedDishId,
        setSelectedDishId,
        activeTrackingOrderId,
        setActiveTrackingOrderId,
        soundEnabled,
        setSoundEnabled,
        newOrderAlert,
        dismissNewOrderAlert,
        isRestaurantOpen,
        setIsRestaurantOpen,
        isOffline,
        setIsOffline,
        simulateSendError,
        setSimulateSendError,
        waiterCalls,
        callWaiter,
        resolveWaiterCall,
        addToCart,
        quickDecrementDish,
        updateCartItemQty,
        removeCartItem,
        getCartItemUnitPrice,
        cartTotal,
        cartCount,
        placeOrder,
        advanceOrderStatus,
        reopenOrder,
        setDishAvailability,
        moveDishOrder,
        addDish,
        updateDish,
      }}
    >
      {children}
    </TawlaContext.Provider>
  );
};

export function useTawla() {
  const ctx = useContext(TawlaContext);
  if (!ctx) throw new Error('useTawla must be used within TawlaProvider');
  return ctx;
}
