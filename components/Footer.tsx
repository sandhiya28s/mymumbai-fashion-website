import Link from "next/link";
import { fallbackMenu } from "@/lib/menu";

export default function Footer() {
  return (
    <footer className="mt-6 bg-[var(--maroon)] text-white border-t border-[var(--gold)]/20">
      <div className="mx-auto grid max-w-7xl gap-4 px-6 py-6 md:grid-cols-3">
        <div>
          <div className="grid h-10 w-10 place-items-center rounded-full border-2 border-[var(--gold)] font-serif text-lg">M</div>
          <p className="mt-2 font-serif text-base">MyMumbai Fashion &amp; Designs</p>
          <p className="mt-1 text-xs text-white/70">Where Fashion Makes A Difference</p>
        </div>
        <div>
          <h2 className="font-serif text-base text-[var(--gold)]">Address</h2>
          <p className="mt-1 text-sm leading-6"><a href="https://www.google.com/maps/search/?api=1&query=MyMumbai+Fashion+%26+Designs+9+Jalan+Avenue+3+One+Ampang+Avenue+68000+Ampang+Selangor+Malaysia" target="_blank" rel="noopener noreferrer" className="text-white hover:text-[var(--gold)] transition-colors">9, Jalan Avenue 3, One Ampang Avenue, 68000 Ampang, Selangor, Malaysia</a></p>
          <p className="mt-1 text-sm">012 561 0701</p>
        </div>
        <div>
          <h2 className="font-serif text-base text-[var(--gold)]">Menu</h2>
          <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-2">{fallbackMenu.slice(0, 15).map(item => <Link key={item.slug} href={item.slug ? `/${item.slug}` : "/"} className="text-sm text-white/80 hover:text-[var(--gold)]">{item.name}</Link>)}</div>
        </div>
      </div>
    </footer>
  );
}
