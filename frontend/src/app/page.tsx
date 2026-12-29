import Link from "next/link";
import { ArrowRight, BedDouble, Maximize2, Users } from "lucide-react";
import { ExperienceSlider } from "@/components/experience-slider";
import { Img } from "@/components/img";
import { MenuOfDay } from "@/components/menu-of-day";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getSite } from "@/lib/api";
import { vnd } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { today, settings: s, rooms, setMenus, experiences } = await getSite();

  return (
    <>
      <SiteHeader name={s.name} logo={s.images.logo} />

      {/* HERO */}
      <section className="relative flex min-h-[92vh] items-end overflow-hidden bg-son-900">
        <Img src={s.images.hero} alt={s.name} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-son-900/90 via-son-900/35 to-son-900/10" />
        <div className="relative mx-auto w-full max-w-6xl px-5 pt-32 pb-16 md:pb-24">
          <div className="rise max-w-2xl text-paper">
            <p className="eyebrow text-paper/75">{s.tagline}</p>
            <h1 className="mt-5 font-serif text-5xl leading-[1.05] md:text-7xl">{s.heroTitle}</h1>
            <p className="mt-6 max-w-xl whitespace-pre-line text-lg leading-relaxed text-paper/80">{s.heroSubtitle}</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href="/dat-ban" className="btn btn-primary px-7 py-3.5">
                Đặt bàn ngay
              </Link>
              <Link href="/dat-phong" className="btn btn-ghost-light px-7 py-3.5">
                Đặt phòng
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* DINING */}
      <section id="am-thuc" className="relative scroll-mt-20 overflow-hidden border-b border-paper-3 bg-paper-2 py-24">
        <div className="fret-bg pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-5">
          <div className="mb-12 grid gap-8 md:grid-cols-2 md:items-end">
            <div>
              <p className="eyebrow">Ẩm thực</p>
              <h2 className="mt-3 font-serif text-4xl md:text-5xl">{s.diningTitle}</h2>
            </div>
            <p className="whitespace-pre-line text-ink-soft md:text-right">{s.diningText}</p>
          </div>
          <MenuOfDay today={today} setMenus={setMenus} />
        </div>
      </section>

      {/* ROOMS */}
      <section id="phong" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
        <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">Lưu trú</p>
            <h2 className="mt-3 font-serif text-4xl md:text-5xl">Hai căn phòng, hai hướng nắng</h2>
          </div>
          <p className="max-w-sm text-ink-soft">
            Nhận phòng {s.checkInTime} · Trả phòng {s.checkOutTime}. Bữa sáng đã gồm trong giá phòng.
          </p>
        </div>

        <div className="grid gap-10 md:grid-cols-2">
          {rooms.map((r, i) => (
            <article key={r.id} className="group">
              <Link href={`/phong/${r.slug}`} className="block overflow-hidden">
                <Img
                  src={r.images[0]}
                  alt={r.name}
                  className="aspect-[4/3] w-full transition duration-700 group-hover:scale-[1.03]"
                />
              </Link>
              <div className="mt-6 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold tracking-[0.25em] text-son uppercase">
                    {i === 0 ? "東 · Đông" : "西 · Tây"}
                  </p>
                  <h3 className="mt-2 font-serif text-3xl">{r.name}</h3>
                </div>
                <p className="text-right">
                  <span className="font-serif text-2xl text-son">{vnd(r.price)}</span>
                  <span className="block text-xs text-ink-soft">/ đêm</span>
                </p>
              </div>
              <p className="mt-3 whitespace-pre-line text-ink-soft">{r.short}</p>
              <div className="mt-5 flex flex-wrap gap-5 text-sm text-ink-soft">
                <span className="flex items-center gap-2"><Users className="size-4 text-son" />{r.capacity} khách</span>
                <span className="flex items-center gap-2"><BedDouble className="size-4 text-son" />{r.bed}</span>
                <span className="flex items-center gap-2"><Maximize2 className="size-4 text-son" />{r.size}</span>
              </div>
              <div className="mt-6 flex gap-3">
                <Link href={`/dat-phong?room=${r.id}`} className="btn btn-primary">Đặt {r.name}</Link>
                <Link href={`/phong/${r.slug}`} className="btn text-son hover:text-son-700">
                  Xem chi tiết <ArrowRight className="size-4" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* EXPERIENCES */}
      {experiences.length > 0 && (
        <section id="trai-nghiem" className="border-t border-paper-3 bg-paper-2 py-24">
          <div className="mx-auto max-w-6xl scroll-mt-20 px-5">
            <ExperienceSlider items={experiences} />
          </div>
        </section>
      )}

      {/* ABOUT */}
      <section id="cau-chuyen" className="mx-auto grid max-w-6xl scroll-mt-20 items-center gap-12 px-5 py-24 md:grid-cols-2 md:gap-20">
        <div className="relative">
          <Img src={s.images.about} alt={s.aboutTitle} className="aspect-[4/5] w-full" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={s.images.logo}
            alt=""
            className="absolute -right-4 -bottom-6 size-28 bg-white p-1.5 shadow-xl md:-right-8 md:size-36"
          />
        </div>
        <div>
          <p className="eyebrow">Câu chuyện</p>
          <h2 className="mt-3 font-serif text-4xl md:text-5xl">{s.aboutTitle}</h2>
          <div className="seal-rule my-8 w-20" />
          <p className="whitespace-pre-line text-lg leading-relaxed text-ink-soft">{s.aboutText}</p>
          <div className="mt-10 grid grid-cols-3 gap-4 border-t border-paper-3 pt-8">
            <div><p className="font-serif text-4xl text-son">2</p><p className="mt-1 text-sm text-ink-soft">phòng riêng tư</p></div>
            <div><p className="font-serif text-4xl text-son">1</p><p className="mt-1 text-sm text-ink-soft">set menu mỗi ngày</p></div>
            <div><p className="font-serif text-4xl text-son">{s.seatsPerSlot}</p><p className="mt-1 text-sm text-ink-soft">chỗ mỗi khung giờ</p></div>
          </div>
        </div>
      </section>

      {/* GALLERY */}
      {s.gallery.length > 0 && (
        <section id="thu-vien" className="scroll-mt-20 pb-24">
          <div className="mx-auto max-w-6xl px-5">
            <p className="eyebrow">Thư viện</p>
            <h2 className="mt-3 mb-10 font-serif text-4xl md:text-5xl">Góc nhỏ nhà Phước</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {s.gallery.map((src, i) => (
                <Img
                  key={src + i}
                  src={src}
                  alt={`Ảnh ${i + 1}`}
                  className="aspect-[4/3] w-full"
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="relative overflow-hidden bg-son text-paper">
        {s.images.dining && (
          <>
            <Img src={s.images.dining} alt="" className="absolute inset-0 h-full w-full" />
            <div className="absolute inset-0 bg-son/85" />
          </>
        )}
        <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-6 px-5 py-16 text-center md:flex-row md:justify-between md:text-left">
          <div>
            <h2 className="font-serif text-3xl md:text-4xl">Hẹn bạn ở nhà Phước</h2>
            <p className="mt-2 text-paper/75">Chỉ hai phòng – nên đặt sớm để giữ chỗ.</p>
          </div>
          <div className="flex gap-3">
            <Link href="/dat-ban" className="btn bg-paper text-son hover:bg-paper-2">Đặt bàn ngay</Link>
            <Link href="/dat-phong" className="btn btn-ghost-light">Đặt phòng</Link>
          </div>
        </div>
      </section>

      <SiteFooter s={s} />
    </>
  );
}
