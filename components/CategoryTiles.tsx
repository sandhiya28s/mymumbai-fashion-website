import Image from "next/image";
import Link from "next/link";

export type CategoryTileData = {
  id: string;
  sortOrder: number;
  label: string;
  image: string | null;
  categorySlug: string | null;
  description: string;
};

type Props = {
  tiles: CategoryTileData[];
  title?: string;
  description?: string;
  eyebrow?: string;
  href?: string;
  linkText?: string;
};

export default function CategoryTiles({
  tiles,
  title = "Featured collections",
  description,
  eyebrow = "Curated for you",
  href = "/shop",
  linkText = "Explore all",
}: Props) {
  return (
    <section id="featured-collections" className="home-section home-featured-section">
      <div className="home-section-inner">
        <div className="home-section-heading">
          <div>
            <p className="home-eyebrow">{eyebrow}</p>
            <h2 className="home-section-title">{title}</h2>
            {description && <p className="home-section-description">{description}</p>}
          </div>
          <Link href={href} className="home-section-link">
            {linkText} <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="home-featured-grid">
          {tiles.slice(0, 4).map((tile) => {
            const content = (
              <>
                <span className="home-featured-image">
                  {tile.image && (
                    <Image
                      src={tile.image}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 20vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                </span>
                <span className="home-featured-copy">
                  <span className="home-featured-title">{tile.label}</span>
                  <span className="home-featured-description">{tile.description}</span>
                  <span className="home-featured-action">Explore collection <span aria-hidden="true">→</span></span>
                </span>
              </>
            );
            const tileClass = "home-featured-tile group";

            return tile.categorySlug ? (
              <Link key={tile.id} href={`/${tile.categorySlug}`} className={tileClass}>
                {content}
              </Link>
            ) : (
              <div key={tile.id} className={tileClass}>
                {content}
              </div>
            );
          })}
        </div>
        {tiles.length > 4 && (
          <div className="home-featured-more">
            <p className="home-featured-more-label">More collections</p>
            <div className="home-featured-more-links">
              {tiles.slice(4).map((tile) => (
                tile.categorySlug ? (
                  <Link key={tile.id} href={`/${tile.categorySlug}`} className="home-featured-more-link">
                    {tile.label}
                  </Link>
                ) : (
                  <span key={tile.id} className="home-featured-more-link">{tile.label}</span>
                )
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
