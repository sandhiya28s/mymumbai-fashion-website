import Link from "next/link";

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
      <div className="home-section-inner">
        <p className="home-eyebrow">{eyebrow}</p>
        <h2 className="home-section-title">{title}</h2>
        <p className="home-story-lead">{description}</p>
        <p className="home-story-body">
          Browse the current collections online, open product pages for more information, or
          contact the team to learn more about tailoring and showroom services.
        </p>
        <div className="home-story-actions">
          <Link href="/shop" className="home-button-secondary">
            Browse the shop <ArrowUpRightIcon />
          </Link>
          <Link href={servicesHref} className="home-story-text-link">
            {buttonText} <ArrowUpRightIcon />
          </Link>
        </div>
      </div>
    </section>
  );
}

function ArrowUpRightIcon() {
  return <span aria-hidden="true" className="home-button-arrow">↗</span>;
}
