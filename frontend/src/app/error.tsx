"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    const t = setTimeout(() => reset(), 4000);
    return () => clearTimeout(t);
  }, [reset]);

  return (
    <div className="grid min-h-screen place-items-center bg-paper px-5 text-center">
      <div className="seal-frame max-w-md bg-white p-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-mark.png" alt="Phước Homestay" className="mx-auto size-16" />
        <h1 className="mt-5 font-serif text-2xl text-ink">Máy chủ đang khởi động lại</h1>
        <p className="mt-2 text-sm text-ink-soft">
          Trang sẽ tự động tải lại sau vài giây. Bạn cũng có thể bấm nút bên dưới để thử ngay.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button onClick={reset} className="btn btn-primary py-2.5 text-xs">
            <RefreshCw className="size-4" /> Thử lại ngay
          </button>
          <Link href="/" className="btn btn-outline py-2.5 text-xs">
            Về trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}
