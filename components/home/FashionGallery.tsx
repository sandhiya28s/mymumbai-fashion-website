import Image from "next/image";
import Link from "next/link";
import type { HomeProduct } from "./ProductSection";

export default function FashionGallery({
  products,
  eyebrow = "Selected product imagery",
  title = "Fashion gallery",
  description = "A compact look at products from across the wider catalog. Open any image to see its product page.",
  href = "/shop",
  linkText = "Explore the shop",
}: {
  products: HomeProduct[];
  eyebrow?: string;
  title?: string;
  description?: string;
  href?: string;
  linkText?: string;
}) {
  const galleryItems = products.filter((product) => product.images[0]).slice(0, 4);
  if (!galleryItems.length) return null;

  return (
    <section className="home-section home-gallery-section">
      <div className="home-section-inner">
        <div className="home-section-heading">
          <div>
            <p className="home-eyebrow">{eyebrow}</p>
            <h2 className="home-section-title">{title}</h2>
            <p className="home-section-description">{description}</p>
          </div>
          <Link href={href} className="home-section-link">
            {linkText} <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="home-gallery-grid">
          {galleryItems.map((product, index) => (
            <Link
              key={product.slug}
              href={`/product/${product.slug}`}
              className={`home-gallery-item home-gallery-item-${index + 1} group`}
            >
              <Image
                src={product.images[0]}
                alt={product.name}
                fill
                sizes="(max-width: 640px) 48vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <span className="home-gallery-shade" />
              <span className="home-gallery-caption">
                <span>{product.categoryName}</span>
                <strong>{product.name}</strong>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
