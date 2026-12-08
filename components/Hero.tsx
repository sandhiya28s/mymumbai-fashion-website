import Image from "next/image";
import Link from "next/link";

type Props = {
  title?: string;
  subtitle?: string;
  image: string | null;
  href?: string;
  eyebrow?: string;
  heading?: string;
  description?: string;
  buttonText?: string;
};

export default function Hero({
  title,
  subtitle,
  image,
  href = "/shop",
  eyebrow = "MyMumbai Fashion & Designs · Ampang",
  heading = "Indian fashion, textiles & more",
  description = "Explore clothing, accessories and home essentials from MyMumbai Fashion & Designs, with styles for everyday choices and special occasions.",
  buttonText = "Shop Now",
}: Props) {
  return (
    <section className="home-hero relative isolate min-h-[380px] overflow-hidden bg-[var(--maroon)] text-white sm:min-h-[430px] md:min-h-[500px]">
      {image && (
        <Image
          src={image}
          alt=""
          fill
          preload
          sizes="100vw"
          className="object-cover"
        />
      )}
      <div className="home-hero-overlay absolute inset-0" />
      <div className="relative mx-auto flex min-h-[380px] max-w-7xl items-center px-4 py-10 sm:min-h-[430px] sm:px-5 sm:py-12 md:min-h-[500px] md:px-8">
        <div className="home-hero-copy max-w-2xl">
          <p className="home-hero-brand mb-3 text-xs font-semibold uppercase tracking-[.2em] sm:tracking-[.24em] md:text-sm text-[var(--gold)]">
            {eyebrow}
          </p>
          <h1 className="max-w-2xl font-serif text-3xl font-semibold leading-[1.1] sm:text-4xl md:text-6xl md:leading-[1.08]">{heading}</h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-white/90 md:text-base md:leading-7">{description}</p>
          {(title || subtitle) && (
            <div className="home-hero-promotion mt-5 inline-flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-1.5 rounded-full border border-[var(--gold)]/30 bg-[var(--gold)]/10">
              {title && <span className="font-semibold text-sm md:text-base">{title}</span>}
              {subtitle && <span className="text-sm md:text-base text-white/80">{subtitle}</span>}
            </div>
          )}
          <div className="mt-7 flex flex-col sm:flex-row gap-3">
            <Link
              href={href}
              className="home-button-primary inline-flex min-h-12 items-center justify-center rounded-full bg-[var(--gold)] px-7 font-semibold text-[var(--maroon)] transition-all hover:-translate-y-0.5 hover:bg-white text-center sm:text-left"
            >
              {buttonText}
            </Link>
            <Link
              href="#categories"
              className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/20 bg-white/10 px-7 font-medium text-white transition-all hover:bg-white/20 hover:-translate-y-0.5 text-center sm:text-left"
            >
              Browse categories
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
