"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight, Clock } from "lucide-react";
import type { Experience } from "@/lib/api";
import { Img } from "./img";

/** Slideshow nằm ngang cho mục Hoạt động trải nghiệm trên landing page. */
export function ExperienceSlider({ items }: { items: Experience[] }) {
  const track = useRef<HTMLDivElement>(null);

  if (!items.length) return null;

  const slide = (dir: -1 | 1) => {
    const el = track.current;
    if (!el) return;
    const step = Math.max(320, el.clientWidth * 0.75);
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  return (
    <div>
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Hoạt động trải nghiệm</p>
          <h2 className="mt-3 font-serif text-4xl md:text-5xl">Sống chậm cùng nhà Phước</h2>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => slide(-1)}
            aria-label="Hoạt động trước"
            className="grid size-10 place-items-center border border-paper-3 bg-white text-ink transition hover:border-son hover:text-son"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => slide(1)}
            aria-label="Hoạt động tiếp theo"
            className="grid size-10 place-items-center border border-paper-3 bg-white text-ink transition hover:border-son hover:text-son"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>
      </div>

      <div
        ref={track}
        className="flex snap-x snap-mandatory gap-6 overflow-x-auto pb-4 [scrollbar-width:thin]"
      >
        {items.map((item) => (
          <article
            key={item.id}
            className="flex w-[84vw] shrink-0 snap-start flex-col border border-paper-3 bg-white sm:w-[360px] lg:w-[380px]"
          >
            <Img
              src={item.image}
              alt={item.title}
              className="aspect-[4/3] w-full"
              label="Ảnh trải nghiệm cập nhật trong Admin"
            />
            <div className="flex flex-1 flex-col p-6">
              {item.subtitle && <p className="eyebrow">{item.subtitle}</p>}
              <h3 className="mt-2 font-serif text-2xl text-ink">{item.title}</h3>
              <p className="mt-3 flex-1 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                {item.description}
              </p>
              {(item.duration || item.price) && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-paper-3 pt-4 text-sm">
                  {item.duration ? (
                    <span className="flex items-center gap-1.5 text-ink-soft">
                      <Clock className="size-4 text-son" /> {item.duration}
                    </span>
                  ) : (
                    <span />
                  )}
                  {item.price && <span className="font-semibold text-son">{item.price}</span>}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
