import { formatPrice } from "@/lib/format-price";

type Props = {
  price: string | number | null;
  salePrice: string | number | null;
  className?: string;
};

export default function ProductPrice({ price, salePrice, className }: Props) {
  const regularPrice = formatPrice(price);
  const discountedPrice = formatPrice(salePrice);
  const currentPrice = discountedPrice ?? regularPrice;
  if (!currentPrice) return null;

  return (
    <p className={className}>
      <span>{currentPrice}</span>
      {discountedPrice && regularPrice && discountedPrice !== regularPrice && (
        <del className="ml-2 font-normal text-black/50">{regularPrice}</del>
      )}
    </p>
  );
}
