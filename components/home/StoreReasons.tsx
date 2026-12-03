import { MapPin, Scissors, ShoppingBag } from "lucide-react";

const reasons = [
  {
    icon: ShoppingBag,
    title: "One catalog, many collections",
    text: "Browse clothing, accessories and home essentials through the existing categories.",
  },
  {
    icon: Scissors,
    title: "Tailoring services",
    text: "Contact the team to ask about tailoring and other showroom services.",
  },
  {
    icon: MapPin,
    title: "Wholesale and retail",
    text: "Visit the MyMumbai Fashion & Designs showroom in Ampang, Selangor.",
  },
];

export default function StoreReasons({
  eyebrow = "The MyMumbai experience",
  title = "Why choose MyMumbai?",
}: {
  eyebrow?: string;
  title?: string;
}) {
  return (
    <section id="why-choose" className="home-story-section">
      <div className="home-section-inner">
        <p className="home-eyebrow">{eyebrow}</p>
        <h2 className="home-reasons-title">{title}</h2>
        {reasons.map(({ icon: Icon, title, text }) => (
          <article key={title} className="home-reason">
            <span className="home-reason-icon"><Icon size={20} aria-hidden="true" /></span>
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}