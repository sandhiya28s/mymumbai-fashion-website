import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import ProductPrice from "@/components/ProductPrice";

export type HomeProduct = {
  id: string;
  name: string;
  slug: string;
  price: string | null;
  salePrice: string | null;
  images: string[];
  ribbon: string | null;
  categoryId: string;
  categoryName: string;
};

type Props = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  products: HomeProduct[];
  viewAllHref?: string;
  viewAllLabel?: string;
};

export default function ProductSection({
  id,
  eyebrow,
  title,
  description,
  products,
  viewAllHref = "/shop",
  viewAllLabel = "View collection",
}: Props) {
  if (!products.length) return null;

  return (
    <section id={id} className="home-section home-product-section">
      <div className="home-section-inner">
        <div className="home-section-heading">
          <div>
            <p className="home-eyebrow">{eyebrow}</p>
            <h2 className="home-section-title">{title}</h2>
            <p className="home-section-description">{description}</p>
          </div>
          <Link href={viewAllHref} className="home-section-link">
            {viewAllLabel} <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="home-product-grid">
          {products.map((product) => {
            return (
              <Link
                key={product.slug}
                href={`/product/${product.slug}`}
                className="home-product-card group"
              >
                <div className="home-product-image">
                  {product.images[0] ? (
                    <Image
                      src={product.images[0]}
                      alt={product.name}
                      fill
                      sizes="(max-width: 640px) 48vw, (max-width: 1024px) 31vw, 23vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <span className="home-product-placeholder">Image coming soon</span>
                  )}
                  {product.ribbon && <span className="home-product-ribbon">{product.ribbon}</span>}
                  <span className="home-product-open" aria-hidden="true">
                    <ArrowUpRight size={17} />
                  </span>
                </div>
                <div className="home-product-details">
                  <p className="home-product-category">{product.categoryName}</p>
                  <h3 className="home-product-name">{product.name}</h3>
                  <ProductPrice price={product.price} salePrice={product.salePrice} className="home-product-price" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
