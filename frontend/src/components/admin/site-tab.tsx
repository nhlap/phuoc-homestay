"use client";

import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { api, type Settings } from "@/lib/api";
import { useAdmin } from "./context";
import { ImageField, ImageListField } from "./image-field";

function Field({ label, value, onChange, area, span }: { label: string; value: string; onChange: (v: string) => void; area?: boolean; span?: boolean }) {
  return (
    <label className={span ? "sm:col-span-2" : ""}>
      <span className="label">{label}</span>
      {area ? (
        <textarea className="input min-h-28" value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className="input" value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border border-paper-3 bg-white p-6">
      <h2 className="mb-5 font-serif text-xl">{title}</h2>
      {children}
    </section>
  );
}

export function SiteTab() {
  const { data, token, reload, notify } = useAdmin();
  const [s, setS] = useState<Settings>(data.settings);
  const [times, setTimes] = useState(data.settings.diningTimes.join(", "));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setS(data.settings);
    setTimes(data.settings.diningTimes.join(", "));
  }, [data.settings]);

  const set = <K extends keyof Settings>(k: K) => (v: Settings[K]) => setS((p) => ({ ...p, [k]: v }));
  const setImg = (k: keyof Settings["images"]) => (v: string) => setS((p) => ({ ...p, images: { ...p.images, [k]: v } }));

  async function save() {
    setBusy(true);
    try {
      const diningTimes = times.split(/[,\s]+/).map((t) => t.trim()).filter(Boolean);
      await api("/api/admin/settings", { method: "PUT", token, body: JSON.stringify({ ...s, diningTimes }) });
      notify("Đã lưu nội dung website.");
      await reload();
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6 pb-24">
      <Card title="Hình ảnh chính">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <ImageField label="Logo" value={s.images.logo} onChange={setImg("logo")} aspect="aspect-square" hint="Ảnh vuông, nền trắng." />
          <ImageField label="Ảnh bìa (hero)" value={s.images.hero} onChange={setImg("hero")} aspect="aspect-video" hint="Ảnh ngang, rộng ≥ 1920px." />
          <ImageField label="Ảnh câu chuyện" value={s.images.about} onChange={setImg("about")} aspect="aspect-[4/5]" />
          <ImageField label="Ảnh ẩm thực" value={s.images.dining} onChange={setImg("dining")} aspect="aspect-[4/3]" />
        </div>
      </Card>

      <Card title="Thư viện ảnh">
        <ImageListField label="Ảnh trong mục Thư viện" value={s.gallery} onChange={set("gallery")} hint="Ảnh thứ 1, 6, 11… hiển thị khổ lớn." />
      </Card>

      <Card title="Nội dung trang chủ">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tên homestay" value={s.name} onChange={set("name")} />
          <Field label="Khẩu hiệu" value={s.tagline} onChange={set("tagline")} />
          <Field label="Tiêu đề lớn" value={s.heroTitle} onChange={set("heroTitle")} span />
          <Field label="Mô tả dưới tiêu đề" value={s.heroSubtitle} onChange={set("heroSubtitle")} area span />
          <Field label="Tiêu đề mục Ẩm thực" value={s.diningTitle} onChange={set("diningTitle")} />
          <Field label="Tiêu đề mục Câu chuyện" value={s.aboutTitle} onChange={set("aboutTitle")} />
          <Field label="Mô tả Ẩm thực" value={s.diningText} onChange={set("diningText")} area />
          <Field label="Nội dung Câu chuyện" value={s.aboutText} onChange={set("aboutText")} area />
        </div>
      </Card>

      <Card title="Liên hệ & vận hành">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Điện thoại" value={s.phone} onChange={set("phone")} />
          <Field label="Zalo (số)" value={s.zalo} onChange={set("zalo")} />
          <Field label="Email" value={s.email} onChange={set("email")} />
          <Field label="Link Google Maps" value={s.mapUrl} onChange={set("mapUrl")} />
          <Field label="Địa chỉ" value={s.address} onChange={set("address")} span />
          <Field label="Giờ nhận phòng" value={s.checkInTime} onChange={set("checkInTime")} />
          <Field label="Giờ trả phòng" value={s.checkOutTime} onChange={set("checkOutTime")} />
          <Field label="Khung giờ đặt bàn (HH:MM, ngăn cách dấu phẩy)" value={times} onChange={setTimes} span />
          <label>
            <span className="label">Số chỗ mỗi khung giờ</span>
            <input className="input" type="number" min={1} value={s.seatsPerSlot} onChange={(e) => set("seatsPerSlot")(Number(e.target.value))} />
          </label>
        </div>
      </Card>

      <div className="fixed right-5 bottom-5 z-40 md:right-10">
        <button onClick={save} disabled={busy} className="btn btn-primary px-6 py-3 shadow-xl">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Lưu thay đổi
        </button>
      </div>
    </div>
  );
}
