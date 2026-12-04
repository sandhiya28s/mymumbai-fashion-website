"use client";

import { ShoppingBag, Check } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";

type Props = {
  sku: string;
  slug: string;
  name: string;
  image?: string;
  price: number;
  disabled?: boolean;
};

export default function QuickAddToCartButton({
  sku,
  slug,
  name,
  image,
  price,
  disabled = false,
}: Props) {
  const { addItem, openCart } = useCart();
  const [added, setAdded] = useState(false);

  if (disabled || !Number.isFinite(price) || price <= 0) {
    return null;
  }

  function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    addItem({ sku, slug, name, image, size: null, price }, 1);
    setAdded(true);
    openCart();
    window.setTimeout(() => setAdded(false), 1400);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="category-quick-add-btn"
      aria-label={`Add ${name} to cart`}
    >
      {added ? (
        <>
          <Check size={14} aria-hidden="true" />
          <span>Added</span>
        </>
      ) : (
        <>
          <ShoppingBag size={14} aria-hidden="true" />
          <span>Add to Cart</span>
        </>
      )}
    </button>
  );
}
