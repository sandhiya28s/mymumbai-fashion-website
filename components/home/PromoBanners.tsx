import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export type HomePromo = {
  eyebrow: string;
  title: string;
  description: string;
  image: string | null;
  href: string;
  action: string;
};

export default function PromoBanners({
  banners,
  eyebrow = "A little more to discover",
  title = "Current highlights",
  description = "Explore the latest promotions and featured updates from MyMumbai.",
}: {
  banners: HomePromo[];
  eyebrow?: string;
  title?: string;
  description?: string;
}) {
  if (!banners.length) return null;

  return (
    <section className="home-promo-section">
      <div className="home-section-inner">
        <div className="home-section-heading">
          <div>
            <p className="home-eyebrow">{eyebrow}</p>
            <h2 className="home-section-title">{title}</h2>
            <p className="home-section-description">{description}</p>
          </div>
        </div>
        <div className="home-promo-grid">
          {banners.map((banner) => (
            <Link key={banner.title} href={banner.href} className="home-promo-card group">
              {banner.image && (
                <span className="home-promo-image">
                  <Image
                    src={banner.image}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 34vw, (max-width: 1024px) 18vw, 15vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </span>
              )}
              <span className="home-promo-content">
                <span className="home-promo-eyebrow">{banner.eyebrow}</span>
                <span className="home-promo-title">{banner.title}</span>
                {banner.description && <span className="home-promo-description">{banner.description}</span>}
                <span className="home-promo-action">
                  {banner.action} <ArrowUpRight size={17} aria-hidden="true" />
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
