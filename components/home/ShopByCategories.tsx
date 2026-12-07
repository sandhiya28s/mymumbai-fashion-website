import Image from "next/image";
import Link from "next/link";

export type HomeCategory = {
  id: string;
  name: string;
  slug: string;
  image: string;
  description: string;
};

export default function ShopByCategories({
  categories,
  eyebrow = "Explore the store",
  title = "Shop by category",
  description = "Discover fashion, accessories and more from our existing collections.",
  href = "/shop",
  linkText = "View the shop",
}: {
  categories: HomeCategory[];
  eyebrow?: string;
  title?: string;
  description?: string;
  href?: string;
  linkText?: string;
}) {
  return (
    <section id="categories" className="home-section home-category-section">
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
        <div className="home-category-grid">
          {categories
  .filter((category) => category.slug !== "engagement-tray")
  .map((category) => (
            <Link
              key={category.id}
              href={`/${category.slug}`}
              className="home-category-card group"
            >
              <span className="home-category-image">
                <Image
                  src={category.image}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 20vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </span>
              <span className="home-category-copy">
                <span className="home-category-name">{category.name}</span>
                <span className="home-category-description">{category.description}</span>
                <span className="home-category-arrow" aria-hidden="true">↗</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
