"use client";

import Image from "next/image";
import { useEffect } from "react";
import { formatPrice } from "@/lib/format-price";
import { useCart } from "./CartProvider";

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP ?? "60125610701";

/** Put this in your header. */
export function CartButton({ className }: { className?: string }) {
  const { count, openCart } = useCart();
  return (
    <button
      type="button"
      onClick={openCart}
      aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}
      className={
        className ??
        "relative rounded border border-[var(--maroon)] bg-white px-3 py-2 text-sm font-semibold text-[var(--maroon)]"
      }
    >
      Cart
      {count > 0 && (
        <span className="ml-2 rounded-full bg-[var(--maroon)] px-2 py-0.5 text-xs text-white">
          {count}
        </span>
      )}
    </button>
  );
}

/** Render once in app/layout.tsx, inside <CartProvider>. */
export default function CartDrawer() {
  const { items, total, isOpen, closeCart, setQty, removeItem } = useCart();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeCart();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, closeCart]);

  function checkout() {
    if (!items.length) return;
    const lines = items.map(
      (i, n) =>
        `${n + 1}. ${i.name} | SKU: ${i.sku}${i.size ? ` | Size: ${i.size}` : ""} | Qty: ${i.qty} | ${formatPrice(i.price * i.qty)}`,
    );
    const msg = `Hello MyMumbai, I would like to order:\n${lines.join("\n")}\nTotal: ${formatPrice(total)}\nPlease confirm availability.`;
    window.open(
      `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40"
          onClick={closeCart}
          aria-hidden="true"
        />
      )}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        aria-hidden={!isOpen}
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-[360px] sm:max-w-[380px] lg:max-w-[320px] flex-col bg-white shadow-2xl transition-transform duration-200 ${
          isOpen ? "translate-x-0" : "invisible translate-x-full"
        }`}
      >
        <header className="flex items-center justify-between border-b border-[var(--gold)]/40 p-4">
          <h2 className="text-lg font-semibold text-[var(--maroon)]">Your Cart</h2>
          <button type="button" onClick={closeCart} aria-label="Close cart" className="text-2xl leading-none">
            ×
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4">
          {items.length === 0 ? (
            <p className="py-10 text-center text-[var(--charcoal)]/60">Your cart is empty.</p>
          ) : (
            items.map((i) => (
              <div key={`${i.sku}|${i.size}`} className="flex gap-3 border-b border-[var(--gold)]/20 py-4">
                {i.image && (
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden bg-white">
                    <Image src={i.image} alt={i.name} fill sizes="64px" className="object-contain" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{i.name}</p>
                  <p className="text-xs text-[var(--charcoal)]/60">
                    SKU: {i.sku}
                    {i.size ? ` · Size: ${i.size}` : ""}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center rounded border border-[var(--gold)]/50">
                      <button type="button" aria-label="Decrease quantity" className="h-8 w-8" onClick={() => setQty(i.sku, i.size, i.qty - 1)}>−</button>
                      <span className="w-8 text-center text-sm">{i.qty}</span>
                      <button type="button" aria-label="Increase quantity" className="h-8 w-8" onClick={() => setQty(i.sku, i.size, i.qty + 1)}>+</button>
                    </div>
                    <span className="text-sm font-semibold">{formatPrice(i.price * i.qty)}</span>
                  </div>
                  <button type="button" onClick={() => removeItem(i.sku, i.size)} className="mt-1 text-xs text-red-700 underline">
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <footer className="border-t border-[var(--gold)]/40 p-4">
          <div className="mb-3 flex justify-between text-lg font-semibold">
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </div>
          <button
            type="button"
            onClick={checkout}
            disabled={!items.length}
            className="w-full rounded bg-[#25d366] px-4 py-3 font-semibold text-[#08331a] disabled:opacity-50"
          >
            Order via WhatsApp
          </button>
        </footer>
      </aside>
    </>
  );
}