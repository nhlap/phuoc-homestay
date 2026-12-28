"use client";

import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { api, type SetMenu } from "@/lib/api";
import { vnd } from "@/lib/format";
import { useAdmin } from "./context";
import { ImageField } from "./image-field";

export function MenusTab() {
  const { data } = useAdmin();
  const isEvenToday = Number(data.today.slice(8, 10)) % 2 === 0;

  return (
    <div className="space-y-6">
      <p className="-mt-4 text-sm text-ink-soft">
        Thực đơn tự động đổi theo ngày: <b>Ngày lẻ</b> phục vụ Set menu 1, <b>Ngày chẵn</b> phục vụ Set menu 2.
      </p>
      <div className="grid gap-8 xl:grid-cols-2">
        <SetMenuEditor parity="odd" label="Ngày lẻ" activeToday={!isEvenToday} initial={data.setMenus.odd} />
        <SetMenuEditor parity="even" label="Ngày chẵn" activeToday={isEvenToday} initial={data.setMenus.even} />
      </div>
    </div>
  );
}

function SetMenuEditor({
  parity,
  label,
  activeToday,
  initial,
}: {
  parity: "even" | "odd";
  label: string;
  activeToday: boolean;
  initial: SetMenu;
}) {
  const { token, reload, notify } = useAdmin();
  const [form, setForm] = useState<SetMenu>(initial);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm(initial);
  }, [initial]);

  async function save() {
    setBusy(true);
    try {
      await api(`/api/admin/set-menus/${parity}`, { method: "PUT", body: JSON.stringify(form), token });
      notify(`Đã lưu ${form.title} (${label}).`);
      await reload();
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="border border-paper-3 bg-white p-6">
      <div className="mb-5 flex items-center justify-between gap-2">
        <p className="eyebrow">{label}</p>
        {activeToday && (
          <span className="bg-son px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-paper uppercase">
            Phục vụ hôm nay
          </span>
        )}
      </div>

      <div className="grid gap-6 sm:grid-cols-[220px_1fr]">
        <ImageField
          label="Ảnh set menu"
          value={form.image}
          onChange={(image) => setForm({ ...form, image })}
          aspect="aspect-[5/7]"
          hint="Tỉ lệ dọc 5:7 hiển thị trọn vẹn ảnh thực đơn."
        />
        <div className="space-y-4">
          <label className="block">
            <span className="label">Tên set menu *</span>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          <label className="block">
            <span className="label">Giá mỗi khách (VNĐ) *</span>
            <input
              className="input"
              type="number"
              min={0}
              step={10000}
              value={form.price}
              onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
            />
            <span className="mt-1 block text-xs text-ink-soft">{vnd(form.price)}</span>
          </label>
          <label className="block">
            <span className="label">Danh sách món</span>
            <textarea
              className="input min-h-40"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>
          <button onClick={save} disabled={busy || !form.title} className="btn btn-primary">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Lưu {label.toLowerCase()}
          </button>
        </div>
      </div>
    </section>
  );
}
