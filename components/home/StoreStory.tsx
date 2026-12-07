
import Link from "next/link";
import Image from "next/image";

export default function StoreStory({
  eyebrow = "More than a collection",
  title = "About MyMumbai2u",
  description = "MyMumbai Fashion & Designs brings Indian textiles, clothing, accessories and home essentials together in one catalog, with a wholesale and retail showroom in Ampang.",
  servicesHref = "/additional-service",
  buttonText = "Explore services",
}: {
  eyebrow?: string;
  title?: string;
  description?: string;
  servicesHref?: string;
  buttonText?: string;
}) {
  return (
    <section id="about" className="home-story-section">
      <div className="home-story-container">

        {/* IMAGE SIDE */}
        <div className="home-story-image-wrap">
          <Image
            src="/images/home/store-story.png"
            alt="MyMumbai Indian fashion and traditional collections"
            fill
            priority={false}
            sizes="(max-width: 768px) 100vw, 50vw"
            className="home-story-image"
          />

          <div className="home-story-image-caption">
            <span>MYMUMBAI FASHION & DESIGNS</span>
            <p>Tradition meets everyday elegance.</p>
          </div>
        </div>

        {/* CONTENT SIDE */}
        <div className="home-story-content">
          <span className="home-eyebrow">
            <span className="home-story-line" />
            {eyebrow}
          </span>

          <h2 className="home-section-title">
            {title}
          </h2>

          <p className="home-story-lead">
            {description}
          </p>

          <p className="home-story-body">
            Browse the current collections online, discover traditional
            styles and accessories, or contact our team to learn more
            about tailoring and showroom services.
          </p>

          <div className="home-story-actions">
            <Link href="/shop" className="home-button-secondary">
              Browse the shop <ArrowUpRightIcon />
            </Link>

            <Link href={servicesHref} className="home-story-text-link">
              {buttonText} <ArrowUpRightIcon />
            </Link>
          </div>

          <div className="home-story-bottom">
            <span>WHOLESALE & RETAIL</span>
            <span>AMPANG, SELANGOR</span>
          </div>
        </div>

      </div>
    </section>
  );
}

function ArrowUpRightIcon() {
  return (
    <span aria-hidden="true" className="home-button-arrow">
      ↗
    </span>
  );
}
