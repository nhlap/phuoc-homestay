import Link from "next/link";
import { notFound } from "next/navigation";
import { BedDouble, Check, Maximize2, Users } from "lucide-react";
import { Img } from "@/components/img";
import { PageShell } from "@/components/page-shell";
import { getSite } from "@/lib/api";
import { vnd } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function RoomPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { rooms, settings } = await getSite();
  const room = rooms.find((r) => r.slug === slug);
  if (!room) notFound();
  const [main, ...rest] = room.images;

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl px-5 py-12">
        <Link href="/#phong" className="text-sm text-ink-soft hover:text-son">← Tất cả phòng</Link>

        <div className="mt-6 grid gap-3 md:grid-cols-4 md:grid-rows-2">
          <Img src={main} alt={room.name} className="aspect-[4/3] w-full md:col-span-3 md:row-span-2 md:aspect-auto md:h-full" />
          {rest.slice(0, 2).map((src) => (
            <Img key={src} src={src} alt={room.name} className="aspect-[4/3] w-full" />
          ))}
        </div>

        <div className="mt-12 grid gap-12 md:grid-cols-[1fr_340px]">
          <div>
            <p className="eyebrow">Phòng nghỉ</p>
            <h1 className="mt-3 font-serif text-5xl">{room.name}</h1>
            <div className="mt-6 flex flex-wrap gap-6 text-ink-soft">
              <span className="flex items-center gap-2"><Users className="size-4 text-son" />Tối đa {room.capacity} khách</span>
              <span className="flex items-center gap-2"><BedDouble className="size-4 text-son" />{room.bed}</span>
              <span className="flex items-center gap-2"><Maximize2 className="size-4 text-son" />{room.size}</span>
            </div>
            <div className="seal-rule my-8 w-20" />
            <p className="whitespace-pre-line text-lg leading-relaxed text-ink-soft">{room.description}</p>
            <h2 className="mt-12 font-serif text-2xl">Tiện nghi</h2>
            <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {room.amenities.map((a) => (
                <li key={a} className="flex items-center gap-2 text-ink-soft"><Check className="size-4 text-son" />{a}</li>
              ))}
            </ul>
          </div>

          <aside className="seal-frame h-fit bg-white p-7 md:sticky md:top-24">
            <p className="text-sm text-ink-soft">Giá từ</p>
            <p className="font-serif text-4xl text-son">{vnd(room.price)}</p>
            <p className="text-sm text-ink-soft">mỗi đêm · đã gồm bữa sáng</p>
            <Link href={`/dat-phong?room=${room.id}`} className="btn btn-primary mt-6 w-full">Đặt {room.name}</Link>
            <p className="mt-5 border-t border-paper-3 pt-5 text-xs leading-relaxed text-ink-soft">
              Nhận phòng {settings.checkInTime} · Trả phòng {settings.checkOutTime}. Đơn sẽ được xác nhận qua điện thoại hoặc Zalo.
            </p>
          </aside>
        </div>
      </div>
    </PageShell>
  );
}
