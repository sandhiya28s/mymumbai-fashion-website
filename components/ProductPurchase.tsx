"use client";

import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP ?? "60125610701";

type Props = {
  name: string;
  slug: string;
  sku: string | null;
  sizes: string[]; // e.g. ["M", "L", "XL", "XXL"]; empty = no size needed
  unitPrice: number | null; // sale price if present, otherwise regular price
  image?: string;
};

export default function ProductPurchase({ name, slug, sku, sizes, unitPrice, image }: Props) {
  const { addItem } = useCart();
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState("");

  const needsSize = sizes.length > 0;
  const itemSku = sku ?? slug; // fall back to slug if SKU is not set yet
  const canBuy = unitPrice !== null && Number.isFinite(unitPrice);

  const clampQty = (n: number) => (Number.isFinite(n) ? Math.max(1, Math.min(99, Math.floor(n))) : 1);

  function validate() {
    if (needsSize && !size) {
      setError("Please select a size.");
      return false;
    }
    setError("");
    return true;
  }

  function add() {
    if (!validate() || !canBuy) return;
    addItem({ sku: itemSku, slug, name, image, size, price: unitPrice! }, qty);
  }

  function enquire() {
    const msg = `Hello, I am interested in ${name} (SKU: ${itemSku})${size ? `, Size: ${size}` : ""}, Qty: ${qty}.`;
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="mt-4">
      {sku && (
        <p className="text-sm text-[var(--charcoal)]/60">
          SKU: <span>{sku}</span>
        </p>
      )}

      {needsSize && (
        <fieldset className="mt-4">
          <legend className="mb-2 font-semibold">Size *</legend>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => (
              <div key={s}>
                <input
                  type="radio"
                  name="size"
                  id={`size-${s}`}
                  value={s}
                  checked={size === s}
                  onChange={() => {
                    setSize(s);
                    setError("");
                  }}
                  className="peer sr-only"
                />
                <label
                  htmlFor={`size-${s}`}
                  className="block min-w-14 cursor-pointer rounded border border-[var(--gold)]/50 px-4 py-2 text-center peer-checked:border-[var(--maroon)] peer-checked:bg-[var(--maroon)] peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--gold)]"
                >
                  {s}
                </label>
              </div>
            ))}
          </div>
        </fieldset>
      )}

      <div className="mt-4">
        <label htmlFor="qty" className="mb-2 block font-semibold">Quantity *</label>
        <div className="inline-flex rounded border border-[var(--gold)]/50">
          <button type="button" aria-label="Decrease quantity" className="h-10 w-10" onClick={() => setQty((q) => clampQty(q - 1))}>−</button>
          <input
            id="qty"
            type="number"
            inputMode="numeric"
            min={1}
            max={99}
            value={qty}
            onChange={(e) => setQty(clampQty(Number(e.target.value)))}
            className="w-14 border-x border-[var(--gold)]/50 text-center"
          />
          <button type="button" aria-label="Increase quantity" className="h-10 w-10" onClick={() => setQty((q) => clampQty(q + 1))}>+</button>
        </div>
      </div>

      <p role="alert" className="mt-2 min-h-5 text-sm text-red-700">{error}</p>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          onClick={add}
          disabled={!canBuy}
          className="min-h-11 w-full rounded bg-[var(--maroon)] px-6 py-3 font-semibold text-white disabled:opacity-50 sm:w-auto"
        >
          Add to Cart
        </button>
        <button
          type="button"
          onClick={enquire}
          className="min-h-11 w-full rounded bg-[#25d366] px-6 py-3 font-semibold text-[#08331a] sm:w-auto"
        >
          Enquire on WhatsApp
        </button>
      </div>
    </div>
  );
}