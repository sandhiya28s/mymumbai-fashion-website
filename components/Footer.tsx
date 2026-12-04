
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

  return (
    <footer className="mt-6 w-full border-t border-[var(--gold)]/20 bg-[var(--maroon)] text-white">

      {/* MAIN FOOTER */}
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-start gap-5 px-5 py-4 sm:px-6 md:grid-cols-3 md:gap-8 md:py-5">

        {/* LEFT - COMPANY */}
        <div className="flex min-w-0 flex-col items-center text-center">
          <div className="grid h-10 w-10 place-items-center rounded-full border-2 border-[var(--gold)] text-lg font-semibold text-[var(--gold)]">
            M
          </div>

          <h2 className="mt-3 text-base font-semibold leading-6">
            MyMumbai Fashion &amp; Designs
          </h2>

          <p className="mt-1 text-xs leading-5 text-white/70">
            Where Fashion Makes A Difference
          </p>
        </div>

        {/* CENTER - MENU */}
        <div className="flex min-w-0 flex-col items-center text-center">
          <h2 className="mt-4 text-base font-semibold leading-6 text-[var(--gold)]">
            Menu
          </h2>

          <nav aria-label="Footer navigation" className="mt-3 w-full">
            <div
              className="mx-auto w-full max-w-[340px] gap-x-4 gap-y-2"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              }}
            >
              {orderedLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="block w-full whitespace-nowrap text-center text-[11px] leading-5 text-white/80 transition-colors hover:text-[var(--gold)]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </nav>
        </div>

        {/* RIGHT - ADDRESS & CONTACT */}
        <div className="flex min-w-0 flex-col items-center text-center">
          <h2 className="mt-3 text-base font-semibold leading-6 text-[var(--gold)]">
            Address &amp; Contact
          </h2>

          <address className="mt-4 max-w-sm text-xs not-italic leading-5 text-white/80">
            <a
              href="https://www.google.com/maps/search/?api=1&query=MyMumbai+Fashion+%26+Designs+9+Jalan+Avenue+3+One+Ampang+Avenue+68000+Ampang+Selangor+Malaysia"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors duration-200 hover:text-[var(--gold)]"
            >
              9, Jalan Avenue 3, One Ampang Avenue,
              <br />
              68000 Ampang, Selangor, Malaysia
            </a>
          </address>
        </div>
      </div>

      {/* COPYRIGHT */}
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-5 py-3 text-center sm:px-6">
          <p className="text-[11px] leading-5 text-white/60">
            © {new Date().getFullYear()} MyMumbai Fashion &amp; Designs. All Rights Reserved.
          </p>
        </div>
      </div>

    </footer>
  );
}
