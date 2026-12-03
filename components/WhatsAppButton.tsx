import Link from "next/link";
import { MessageCircle } from "lucide-react";

export default function WhatsAppButton() {
  return <Link href="https://wa.me/60125610701" target="_blank" aria-label="WhatsApp enquiry" className="fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full bg-[#25D369] text-white shadow-lg transition-transform hover:scale-105"><MessageCircle fill="currentColor" /></Link>;
}
