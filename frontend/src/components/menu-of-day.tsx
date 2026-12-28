"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight, UtensilsCrossed } from "lucide-react";
import type { SetMenus } from "@/lib/api";
import { vnd } from "@/lib/format";
import { Img } from "./img";

/** Slideshow nằm ngang cho 2 set menu luân phiên: Ngày lẻ Set 1, Ngày chẵn Set 2. */
export function MenuOfDay({ today, setMenus }: { today: string; setMenus: SetMenus }) {
  const isEvenToday = Number(today.slice(8, 10)) % 2 === 0;
  const slides = [
    { key: "odd" as const, tag: "Ngày lẻ", activeToday: !isEvenToday, menu: setMenus.odd },
    { key: "even" as const, tag: "Ngày chẵn", activeToday: isEvenToday, menu: setMenus.even },
  ];
  const [index, setIndex] = useState(isEvenToday ? 1 : 0);

  const prev = () => setIndex((i) => (i - 1 + slides.length) % slides.length);
  const next = () => setIndex((i) => (i + 1) % slides.length);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex border border-paper-3 bg-white p-1">
          {slides.map((s, i) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setIndex(i)}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold transition ${
                index === i ? "bg-son text-paper" : "text-ink-soft hover:text-son"
              }`}
            >
              <span>{s.tag} · {s.menu.title}</span>
              {s.activeToday && (
                <span className={`rounded-full px-2 py-0.5 text-[10px] uppercase ${index === i ? "bg-paper/20 text-paper" : "bg-son-50 text-son"}`}>
                  Hôm nay
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={prev}
            aria-label="Set menu trước"
            className="grid size-10 place-items-center border border-paper-3 bg-white text-ink transition hover:border-son hover:text-son"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Set menu tiếp theo"
            className="grid size-10 place-items-center border border-paper-3 bg-white text-ink transition hover:border-son hover:text-son"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>
      </div>

      <div className="overflow-hidden border border-paper-3 bg-white">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {slides.map(({ key, tag, activeToday, menu }) => (
            <div key={key} className="w-full shrink-0 p-6 md:p-10">
              <div className="grid items-center gap-8 md:grid-cols-[minmax(0,360px)_1fr] md:gap-12">
                <div className="seal-frame bg-paper p-2">
                  <Img
                    src={menu.image}
                    alt={menu.title}
                    className="aspect-[5/7] w-full"
                    label="Ảnh set menu sẽ cập nhật trong Admin"
                  />
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="eyebrow">{tag}</span>
                    {activeToday && (
                      <span className="bg-son px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-paper uppercase">
                        Phục vụ hôm nay
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 font-serif text-4xl leading-tight text-ink md:text-5xl">{menu.title}</h3>
                  <div className="seal-rule my-5 w-16" />
                  <p className="whitespace-pre-line text-base leading-relaxed text-ink-soft md:text-lg">
                    {menu.description}
                  </p>
                  <p className="mt-7 flex items-baseline gap-2">
                    <span className="font-serif text-3xl text-son">{vnd(menu.price)}</span>
                    <span className="text-sm text-ink-soft">/ khách</span>
                  </p>
                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <Link href="/dat-ban" className="btn btn-primary px-7 py-3">
                      <UtensilsCrossed className="size-4" /> Đặt bàn ngay
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex justify-center gap-2">
        {slides.map((s, i) => (
          <button
            key={s.key}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Xem ${s.menu.title}`}
            className={`h-2 transition-all ${index === i ? "w-8 bg-son" : "w-2 bg-paper-3 hover:bg-son/50"}`}
          />
        ))}
      </div>
    </div>
  );
}
