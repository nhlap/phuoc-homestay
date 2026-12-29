import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import type { Settings } from "@/lib/api";

export function SiteFooter({ s }: { s: Settings }) {
  return (
    <footer id="lien-he" className="relative overflow-hidden bg-son-900 text-paper">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.images.logo} alt="" className="size-16 bg-paper p-1" />
            <div>
              <p className="font-serif text-2xl">{s.name}</p>
              <p className="text-sm text-paper/60">{s.tagline}</p>
            </div>
          </div>
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-paper/70">
            Nhận phòng từ {s.checkInTime} · Trả phòng trước {s.checkOutTime}. Đặt bàn trước để bếp chuẩn bị chu đáo.
          </p>
        </div>

        <div className="space-y-3 text-sm">
          <p className="eyebrow text-paper/50">Liên hệ</p>
          <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="flex items-center gap-3 hover:text-gold">
            <Phone className="size-4" /> {s.phone}
          </a>
          <a href={`https://zalo.me/${s.zalo}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:text-gold">
            <span className="grid size-4 place-items-center text-[9px] font-bold">Z</span> Zalo {s.zalo}
          </a>
          <a href={`mailto:${s.email}`} className="flex items-center gap-3 hover:text-gold">
            <Mail className="size-4" /> {s.email}
          </a>
          <a href={s.mapUrl} target="_blank" rel="noreferrer" className="flex items-start gap-3 whitespace-pre-line hover:text-gold">
            <MapPin className="mt-0.5 size-4 shrink-0" /> {s.address}
          </a>
        </div>

        <div className="space-y-3 text-sm">
          <p className="eyebrow text-paper/50">Đặt chỗ</p>
          <Link href="/dat-ban" className="block hover:text-gold">Đặt bàn ngay</Link>
          <Link href="/dat-phong" className="block hover:text-gold">Đặt phòng</Link>
          <a href="/#am-thuc" className="block hover:text-gold">Thực đơn theo ngày</a>
          <a href="/#trai-nghiem" className="block hover:text-gold">Hoạt động trải nghiệm</a>
          <Link href="/admin" className="block text-paper/40 hover:text-gold">Quản trị</Link>
        </div>
      </div>
      <div className="border-t border-paper/10 py-5 text-center text-xs text-paper/40">
        © {new Date().getFullYear()} {s.name}
      </div>
    </footer>
  );
}
