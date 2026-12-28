"use client";

import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { api, type Room } from "@/lib/api";
import { vnd } from "@/lib/format";
import { useAdmin } from "./context";
import { ImageListField } from "./image-field";

export function RoomsTab() {
  const { data } = useAdmin();
  return (
    <div className="space-y-10">
      {data.rooms.map((r) => (
        <RoomEditor key={r.id} room={r} />
      ))}
    </div>
  );
}

function RoomEditor({ room }: { room: Room }) {
  const { token, reload, notify } = useAdmin();
  const [form, setForm] = useState(room);
  const [amenities, setAmenities] = useState(room.amenities.join(", "));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm(room);
    setAmenities(room.amenities.join(", "));
  }, [room]);

  const set = <K extends keyof Room>(k: K, v: Room[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    setBusy(true);
    try {
      const { id: _id, slug: _slug, ...body } = form;
      await api(`/api/admin/rooms/${room.id}`, {
        method: "PUT",
        token,
        body: JSON.stringify({ ...body, amenities: amenities.split(",").map((a) => a.trim()).filter(Boolean) }),
      });
      notify(`Đã lưu ${form.name}.`);
      await reload();
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="border border-paper-3 bg-white p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl">{form.name}</h2>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} className="accent-son" />
          Hiển thị & nhận đặt
        </label>
      </div>

      <ImageListField
        label="Ảnh phòng"
        value={form.images}
        onChange={(v) => set("images", v)}
        hint="Ảnh đầu tiên hiển thị ở trang chủ. Rê chuột lên ảnh để đổi thứ tự hoặc xóa."
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="sm:col-span-2">
          <span className="label">Tên phòng</span>
          <input className="input" value={form.name} onChange={(e) => set("name", e.target.value)} />
        </label>
        <label>
          <span className="label">Giá / đêm (VNĐ)</span>
          <input className="input" type="number" min={0} step={10000} value={form.price} onChange={(e) => set("price", Number(e.target.value))} />
          <span className="mt-1 block text-xs text-ink-soft">{vnd(form.price)}</span>
        </label>
        <label>
          <span className="label">Số khách tối đa</span>
          <input className="input" type="number" min={1} max={10} value={form.capacity} onChange={(e) => set("capacity", Number(e.target.value))} />
        </label>
        <label className="sm:col-span-2">
          <span className="label">Giường</span>
          <input className="input" value={form.bed} onChange={(e) => set("bed", e.target.value)} />
        </label>
        <label className="sm:col-span-2">
          <span className="label">Diện tích</span>
          <input className="input" value={form.size} onChange={(e) => set("size", e.target.value)} />
        </label>
        <label className="sm:col-span-2 lg:col-span-4">
          <span className="label">Mô tả ngắn (trang chủ)</span>
          <input className="input" value={form.short} onChange={(e) => set("short", e.target.value)} />
        </label>
        <label className="sm:col-span-2 lg:col-span-4">
          <span className="label">Mô tả chi tiết</span>
          <textarea className="input min-h-28" value={form.description} onChange={(e) => set("description", e.target.value)} />
        </label>
        <label className="sm:col-span-2 lg:col-span-4">
          <span className="label">Tiện nghi (ngăn cách bằng dấu phẩy)</span>
          <input className="input" value={amenities} onChange={(e) => setAmenities(e.target.value)} />
        </label>
      </div>

      <button onClick={save} disabled={busy} className="btn btn-primary mt-6">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Lưu {form.name}
      </button>
    </section>
  );
}
