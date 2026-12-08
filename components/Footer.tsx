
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
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-8 md:grid-cols-3 md:gap-6 md:py-5">

        {/* COMPANY */}
        <div className="flex flex-col items-center text-center md:items-start md:text-left">
          <div className="grid h-9 w-9 place-items-center rounded-full border border-[var(--gold)] text-lg font-semibold text-[var(--gold)]">
            M
          </div>

          <h2 className="mt-2 text-sm font-semibold tracking-wide">
            MyMumbai Fashion &amp; Designs
          </h2>

          <p className="mt-1 text-xs leading-4 text-white/70">
            Where Fashion Makes A Difference
          </p>
        </div>

        {/* MENU */}
        <div className="flex flex-col items-center text-center md:items-start md:text-left">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--gold)]">
            Menu
          </h2>

          <nav aria-label="Footer navigation">
            <ul className="flex flex-col items-center gap-0 md:items-start">
              {orderedLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-xs leading-5 text-white/75 transition-colors duration-200 hover:text-[var(--gold)]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}

              {/* BLOG LINK */}
              <li>
                <Link
                  href="/blog"
                  className="text-xs leading-5 text-white/75 transition-colors duration-200 hover:text-[var(--gold)]"
                >
                  Blog
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        {/* ADDRESS & CONTACT */}
        <div className="flex flex-col items-center text-center md:items-start md:text-left">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--gold)]">
            Address &amp; Contact
          </h2>

          <address className="max-w-xs text-xs not-italic leading-5 text-white/75">
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors duration-200 hover:text-[var(--gold)]"
            >
              9, Jalan Avenue 3, One Ampang Avenue, 68000 Ampang, Selangor, Malaysia
            </a>
          </address>

          <div className="mt-2 flex flex-col gap-1 text-xs text-white/75">
            <a
              href="tel:+60125610701"
              className="transition-colors hover:text-[var(--gold)]"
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
            className="mt-2 inline-flex text-xs font-semibold text-[var(--gold)] transition-colors hover:text-white"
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
