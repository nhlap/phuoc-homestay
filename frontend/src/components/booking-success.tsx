import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

export function BookingSuccess({
  code,
  title,
  lines,
  total,
}: {
  code: string;
  title: string;
  lines: [string, string][];
  total: string;
}) {
  return (
    <div className="rise mx-auto max-w-xl">
      <div className="seal-frame bg-white p-8 text-center md:p-10">
        <CheckCircle2 className="mx-auto size-12 text-son" />
        <h2 className="mt-4 font-serif text-3xl">{title}</h2>
        <p className="mt-2 text-ink-soft">Nhà Phước sẽ liên hệ để xác nhận trong thời gian sớm nhất.</p>
        <div className="mx-auto mt-6 inline-block border border-dashed border-son/50 bg-son-50 px-5 py-2">
          <span className="text-xs tracking-widest text-ink-soft uppercase">Mã đơn </span>
          <span className="font-mono text-lg font-semibold text-son">{code}</span>
        </div>
        <dl className="mt-8 divide-y divide-paper-3 border-y border-paper-3 text-left text-sm">
          {lines.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-3">
              <dt className="text-ink-soft">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
          <div className="flex justify-between py-3">
            <dt className="text-ink-soft">Tạm tính</dt>
            <dd className="font-serif text-xl text-son">{total}</dd>
          </div>
        </dl>
        <Link href="/" className="btn btn-outline mt-8">Về trang chủ</Link>
      </div>
    </div>
  );
}
