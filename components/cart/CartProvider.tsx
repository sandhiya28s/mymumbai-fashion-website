"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type CartItem = {
  sku: string;
  slug: string;
  name: string;
  image?: string;
  size: string | null;
  price: number;
  qty: number;
};

type CartContextValue = {
  items: CartItem[];
  count: number;
  total: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: Omit<CartItem, "qty">, qty: number) => void;
  setQty: (sku: string, size: string | null, qty: number) => void;
  removeItem: (sku: string, size: string | null) => void;
  clear: () => void;
};

const STORAGE_KEY = "mm_cart_v1";
const MAX_QTY = 99;
const CartContext = createContext<CartContextValue | null>(null);

const same = (a: CartItem, sku: string, size: string | null) =>
  a.sku === sku && a.size === size;

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // Load after mount (avoids hydration mismatch)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      /* ignore corrupt or blocked storage */
    }
    setLoaded(true);
  }, []);

  // Save only after the first load, so we never overwrite with []
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* ignore */
    }
  }, [items, loaded]);

  const addItem = useCallback((item: Omit<CartItem, "qty">, qty: number) => {
    setItems((prev) => {
      const found = prev.find((i) => same(i, item.sku, item.size));
      if (found) {
        return prev.map((i) =>
          same(i, item.sku, item.size)
            ? { ...i, qty: Math.min(MAX_QTY, i.qty + qty) }
            : i,
        );
      }
      return [...prev, { ...item, qty: Math.min(MAX_QTY, qty) }];
    });
    setIsOpen(true);
  }, []);

  const setQty = useCallback((sku: string, size: string | null, qty: number) => {
    setItems((prev) =>
      prev.map((i) =>
        same(i, sku, size) ? { ...i, qty: Math.max(1, Math.min(MAX_QTY, qty)) } : i,
      ),
    );
  }, []);

  const removeItem = useCallback((sku: string, size: string | null) => {
    setItems((prev) => prev.filter((i) => !same(i, sku, size)));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((n, i) => n + i.qty, 0),
      total: items.reduce((s, i) => s + i.price * i.qty, 0),
      isOpen,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      addItem,
      setQty,
      removeItem,
      clear,
    }),
    [items, isOpen, addItem, setQty, removeItem, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}