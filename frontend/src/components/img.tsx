import { ImageOff } from "lucide-react";

/** Ảnh có nền chờ: khi chưa có ảnh, hiện khung nhắc cập nhật trong Admin. */
export function Img({
  src,
  alt,
  className = "",
  label = "Chưa có ảnh – cập nhật trong Admin",
}: {
  src?: string;
  alt: string;
  className?: string;
  label?: string;
}) {
  if (!src) {
    return (
      <div className={`relative flex items-center justify-center overflow-hidden bg-paper-2 ${className}`}>
        <div className="fret-bg absolute inset-0" />
        <div className="relative flex flex-col items-center gap-2 px-4 text-center text-xs text-ink-soft">
          <ImageOff className="size-6 text-son/60" />
          {label}
        </div>
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={`object-cover ${className}`} loading="lazy" />;
}
