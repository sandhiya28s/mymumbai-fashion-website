type Props = {
  text: string;                 // category name, e.g. "Women Wear"
  label?: string;               // e.g. "MyMumbai Collection"
};

export default function HeroMarquee({ text, label = "MyMumbai Collection" }: Props) {
  return (
    <div className="hero-marquee" aria-hidden="true">
      <div className="hero-marquee-track">
        {[0, 1].map((group) => (
          <div className="hero-marquee-group" key={group}>
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i}>
                <b>{text}</b>
                <i>◆</i>
                <em>{label}</em>
                <i>◆</i>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}