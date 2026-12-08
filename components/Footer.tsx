
import Link from "next/link";
import { FOOTER_NAV_LINKS } from "@/lib/navigation-config";

export default function Footer() {
  const menuOrder = [
    "Kids",
    "Metal Ware",
    "Gents",
    "Home & Festive",
    "Women's Wear",
    "Organic & Grocery",
    "Tailoring & Services",
    "Beauty & Accessories",
  ];

  const orderedLinks = menuOrder
    .map((label) =>
      FOOTER_NAV_LINKS.find((item) => item.label === label)
    )
    .filter((item) => item !== undefined);

  const mapUrl =
    "https://www.google.com/maps/search/?api=1&query=MyMumbai+Fashion+%26+Designs+9+Jalan+Avenue+3+One+Ampang+Avenue+68000+Ampang+Selangor+Malaysia";

  return (
    <footer className="mt-2 w-full border-t border-[var(--gold)]/30 bg-[var(--maroon)] text-white">
      {/* MAIN FOOTER */}
      <div className="mx-auto grid w-full max-w-7xl grid-cols-3 gap-2 px-3 py-4 sm:gap-4 sm:px-6 md:gap-6 md:px-8 md:py-5">

        {/* COMPANY */}
        <div className="flex min-w-0 flex-col items-start text-left">
          <div className="grid h-7 w-7 place-items-center rounded-full border border-[var(--gold)] text-sm font-semibold text-[var(--gold)] md:h-9 md:w-9 md:text-lg">
            M
          </div>

          <h2 className="mt-1.5 text-[11px] font-semibold leading-tight tracking-wide sm:text-xs md:mt-2 md:text-sm">
            MyMumbai Fashion &amp; Designs
          </h2>

          <p className="mt-1 text-[10px] leading-3.5 text-white/70 md:text-xs md:leading-4">
            Where Fashion Makes A Difference
          </p>
        </div>

        {/* MENU */}
        <div className="flex min-w-0 flex-col items-start text-left">
          <h2 className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--gold)] sm:text-[11px] md:mb-2 md:text-xs md:tracking-[0.16em]">
            Menu
          </h2>

          <nav aria-label="Footer navigation" className="w-full min-w-0">
            <ul className="flex flex-col items-start gap-0.5 md:gap-0">
              {orderedLinks.map((item) => (
                <li key={item.href} className="w-full min-w-0">
                  <Link
                    href={item.href}
                    className="block break-words text-[10px] leading-4 text-white/75 transition-colors duration-200 hover:text-[var(--gold)] sm:text-[11px] md:text-xs md:leading-5"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}

              {/* BLOG LINK */}
              <li className="w-full min-w-0">
                <Link
                  href="/blog"
                  className="block break-words text-[10px] leading-4 text-white/75 transition-colors duration-200 hover:text-[var(--gold)] sm:text-[11px] md:text-xs md:leading-5"
                >
                  Blog
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        {/* ADDRESS & CONTACT */}
        <div className="flex min-w-0 flex-col items-start text-left">
          <h2 className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--gold)] sm:text-[11px] md:mb-2 md:text-xs md:tracking-[0.16em]">
            Address &amp; Contact
          </h2>

          <address className="max-w-xs break-words text-[10px] not-italic leading-3.5 text-white/75 sm:text-[11px] md:text-xs md:leading-5">
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors duration-200 hover:text-[var(--gold)]"
            >
              9, Jalan Avenue 3, One Ampang Avenue, 68000 Ampang, Selangor, Malaysia
            </a>
          </address>

          <div className="mt-1.5 flex w-full min-w-0 flex-col gap-1 text-[10px] text-white/75 sm:text-[11px] md:mt-2 md:text-xs">
            <a
              href="tel:+60125610701"
              className="break-words transition-colors hover:text-[var(--gold)]"
            >
              +60 12-561 0701
            </a>

            <a
              href="mailto:mymumbaifd@gmail.com"
              className="break-all transition-colors hover:text-[var(--gold)]"
            >
              mymumbaifd@gmail.com
            </a>
          </div>

          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1.5 inline-flex text-[10px] font-semibold text-[var(--gold)] transition-colors hover:text-white sm:text-[11px] md:mt-2 md:text-xs"
          >
            Get directions →
          </a>
        </div>
      </div>

      {/* COPYRIGHT */}
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-5 py-1.5 text-center">
          <p className="text-[11px] leading-4 text-white/55">
            © {new Date().getFullYear()} MyMumbai Fashion &amp; Designs.
            All Rights Reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
