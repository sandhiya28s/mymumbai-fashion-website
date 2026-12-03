
import Link from "next/link";
import { fallbackMenu } from "@/lib/menu";

export default function Footer() {
  return (
    <footer className="mt-6 w-full border-t border-[var(--gold)]/20 bg-[var(--maroon)] text-white">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-5 py-8 sm:px-6 md:grid-cols-3 md:gap-6 md:py-10">

        {/* Company Information */}
        <div className="min-w-0">
          <div className="grid h-10 w-10 place-items-center rounded-full border-2 border-[var(--gold)] font-serif text-lg">
            M
          </div>

          <p className="mt-3 font-serif text-base">
            MyMumbai Fashion &amp; Designs
          </p>

          <p className="mt-1 text-xs leading-5 text-white/70">
            Where Fashion Makes A Difference
          </p>
        </div>

        {/* Address and Contact */}
        <div className="min-w-0">
          <h2 className="font-serif text-base text-[var(--gold)]">
            Address
          </h2>

          <p className="mt-2 break-words text-sm leading-6">
            <a
              href="https://www.google.com/maps/search/?api=1&query=MyMumbai+Fashion+%26+Designs+9+Jalan+Avenue+3+One+Ampang+Avenue+68000+Ampang+Selangor+Malaysia"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-[var(--gold)]"
            >
              9, Jalan Avenue 3, One Ampang Avenue, 68000 Ampang, Selangor,
              Malaysia
            </a>
          </p>

          <p className="mt-2 text-sm">
            012 561 0701
          </p>
        </div>

        {/* Footer Menu */}
        <div className="min-w-0">
          <h2 className="font-serif text-base text-[var(--gold)]">
            Menu
          </h2>

          <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
            {fallbackMenu.slice(0, 15).map((item) => (
              <Link
                key={item.slug}
                href={item.slug ? `/${item.slug}` : "/"}
                className="break-words text-sm leading-5 text-white/80 transition-colors hover:text-[var(--gold)]"
              >
                {item.name}
              </Link>
            ))}
          </div>
        </div>

      </div>
    </footer>
  );
}
