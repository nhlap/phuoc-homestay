"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

const NAV = [
  { href: "/#am-thuc", label: "Ẩm thực" },
  { href: "/#phong", label: "Phòng" },
  { href: "/#trai-nghiem", label: "Trải nghiệm" },
  { href: "/#cau-chuyen", label: "Câu chuyện" },
  { href: "/#thu-vien", label: "Thư viện" },
  { href: "/#lien-he", label: "Liên hệ" },
];

export function SiteHeader({ name, logo, solid = false }: { name: string; logo: string; solid?: boolean }) {
  const [scrolled, setScrolled] = useState(solid);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (solid) return;
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [solid]);

  const light = false;

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-paper-3 bg-paper/95 text-ink backdrop-blur transition-colors duration-300">
      <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} alt={`Logo ${name}`} className="size-10 bg-white p-0.5" />
          <span className="font-serif text-xl tracking-wide">{name}</span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm whitespace-nowrap lg:flex">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="opacity-85 transition hover:text-son hover:opacity-100">
              {n.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 whitespace-nowrap lg:flex">
          <Link href="/dat-ban" className="btn btn-primary py-2 text-xs">
            Đặt bàn ngay
          </Link>
          <Link href="/dat-phong" className={`btn py-2 text-xs ${light ? "btn-ghost-light" : "btn-outline"}`}>
            Đặt phòng
          </Link>
        </div>

        <button className="lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="Mở menu">
          {open ? <X /> : <Menu />}
        </button>
      </div>

      {open && (
        <div className="border-t border-paper-3 bg-paper px-5 pb-6 lg:hidden">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} onClick={() => setOpen(false)} className="block border-b border-paper-3 py-3">
              {n.label}
            </a>
          ))}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link href="/dat-ban" className="btn btn-primary">
              Đặt bàn ngay
            </Link>
            <Link href="/dat-phong" className="btn btn-outline">
              Đặt phòng
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
