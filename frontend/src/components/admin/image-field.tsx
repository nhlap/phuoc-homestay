"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { Img } from "../img";
import { uploadImages, useAdmin } from "./context";

/** Một ảnh: xem trước + tải ảnh mới + xóa. */
export function ImageField({
  label,
  value,
  onChange,
  aspect = "aspect-[4/3]",
  hint,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  aspect?: string;
  hint?: string;
}) {
  const { token, notify } = useAdmin();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function pick(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      const [url] = await uploadImages(token, files);
      onChange(url);
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div>
      <p className="label">{label}</p>
      <div className={`group relative overflow-hidden border border-paper-3 bg-white ${aspect}`}>
        <Img src={value} alt={label} className="h-full w-full" label="Chưa có ảnh" />
        <div className="absolute inset-0 flex items-center justify-center gap-2 bg-ink/50 opacity-0 transition group-hover:opacity-100">
          <button type="button" className="btn bg-paper py-2 text-xs text-ink" onClick={() => input.current?.click()}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} Đổi ảnh
          </button>
          {value && (
            <button type="button" className="btn bg-son py-2 text-xs text-paper" onClick={() => onChange("")}>
              <Trash2 className="size-4" />
            </button>
          )}
        </div>
        {busy && <div className="absolute inset-0 grid place-items-center bg-paper/70"><Loader2 className="animate-spin text-son" /></div>}
      </div>
      {hint && <p className="mt-1.5 text-xs text-ink-soft">{hint}</p>}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files)} />
    </div>
  );
}

/** Danh sách ảnh: thêm nhiều ảnh, xóa, đổi thứ tự. Ảnh đầu tiên là ảnh đại diện. */
export function ImageListField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string[];
  onChange: (urls: string[]) => void;
  hint?: string;
}) {
  const { token, notify } = useAdmin();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function pick(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      onChange([...value, ...(await uploadImages(token, files))]);
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  const move = (i: number, d: number) => {
    const next = [...value];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div>
      <p className="label">{label}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {value.map((src, i) => (
          <div key={src + i} className="group relative aspect-[4/3] overflow-hidden border border-paper-3 bg-white">
            <Img src={src} alt="" className="h-full w-full" />
            {i === 0 && <span className="absolute top-2 left-2 bg-son px-2 py-0.5 text-[10px] font-semibold text-paper">ẢNH CHÍNH</span>}
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-ink/60 p-1.5 opacity-0 transition group-hover:opacity-100">
              <div className="flex gap-1">
                <button type="button" onClick={() => move(i, -1)} className="p-1 text-paper hover:text-gold" aria-label="Sang trái"><ChevronLeft className="size-4" /></button>
                <button type="button" onClick={() => move(i, 1)} className="p-1 text-paper hover:text-gold" aria-label="Sang phải"><ChevronRight className="size-4" /></button>
              </div>
              <button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))} className="p-1 text-paper hover:text-son-50" aria-label="Xóa">
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex aspect-[4/3] flex-col items-center justify-center gap-2 border-2 border-dashed border-paper-3 text-sm text-ink-soft transition hover:border-son hover:text-son"
        >
          {busy ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
          Thêm ảnh
        </button>
      </div>
      {hint && <p className="mt-1.5 text-xs text-ink-soft">{hint}</p>}
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => pick(e.target.files)} />
    </div>
  );
}
