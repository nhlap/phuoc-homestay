import { getSite } from "@/lib/api";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/** Khung chung cho trang con: header nền sáng + footer. */
export async function PageShell({ children }: { children: React.ReactNode }) {
  const { settings } = await getSite();
  return (
    <>
      <SiteHeader name={settings.name} logo={settings.images.logo} solid />
      <main className="pt-18">{children}</main>
      <SiteFooter s={settings} />
    </>
  );
}

export function PageTitle({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden border-b border-paper-3 bg-paper-2">
      <div className="fret-bg pointer-events-none absolute inset-0" />
      <div className="relative mx-auto max-w-6xl px-5 py-14">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-3 font-serif text-4xl md:text-5xl">{title}</h1>
        {children && <div className="mt-4 max-w-2xl text-ink-soft">{children}</div>}
      </div>
    </div>
  );
}
