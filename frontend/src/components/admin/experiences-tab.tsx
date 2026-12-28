"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { api, type Experience } from "@/lib/api";
import { useAdmin } from "./context";
import { ImageField } from "./image-field";

const EMPTY: Omit<Experience, "id"> = {
  title: "",
  subtitle: "",
  description: "",
  price: "",
  duration: "",
  image: "",
  active: true,
};

export function ExperiencesTab() {
  const { data } = useAdmin();
  const [adding, setAdding] = useState(false);

  return (
    <div className="space-y-6">
      <div className="-mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">
          Các hoạt động hiển thị dạng slideshow trong mục <b>Hoạt động trải nghiệm</b> trên trang chủ.
        </p>
        {!adding && (
          <button onClick={() => setAdding(true)} className="btn btn-primary py-2 text-xs">
            <Plus className="size-4" /> Thêm trải nghiệm
          </button>
        )}
      </div>

      {adding && <ExperienceEditor isNew initial={EMPTY} onDone={() => setAdding(false)} />}

      {data.experiences.map((item) => (
        <ExperienceEditor key={item.id} id={item.id} initial={item} />
      ))}

      {!data.experiences.length && !adding && (
        <p className="border border-dashed border-paper-3 bg-white p-10 text-center text-ink-soft">
          Chưa có hoạt động trải nghiệm nào. Bấm “Thêm trải nghiệm” để tạo mới.
        </p>
      )}
    </div>
  );
}

function ExperienceEditor({
  id,
  initial,
  isNew = false,
  onDone,
}: {
  id?: string;
  initial: Omit<Experience, "id">;
  isNew?: boolean;
  onDone?: () => void;
}) {
  const { token, reload, notify } = useAdmin();
  const [form, setForm] = useState<Omit<Experience, "id">>(initial);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm(initial);
  }, [initial]);

  const set = <K extends keyof Omit<Experience, "id">>(k: K, v: Omit<Experience, "id">[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    setBusy(true);
    try {
      if (isNew) {
        await api("/api/admin/experiences", { method: "POST", token, body: JSON.stringify(form) });
        notify(`Đã thêm "${form.title}".`);
      } else {
        await api(`/api/admin/experiences/${id}`, { method: "PUT", token, body: JSON.stringify(form) });
        notify(`Đã lưu "${form.title}".`);
      }
      await reload();
      onDone?.();
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!id || !confirm(`Xóa hoạt động "${form.title}"?`)) return;
    setBusy(true);
    try {
      await api(`/api/admin/experiences/${id}`, { method: "DELETE", token });
      notify("Đã xóa hoạt động.");
      await reload();
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`border bg-white p-6 ${isNew ? "border-son" : "border-paper-3"}`}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-xl">{isNew ? "Thêm hoạt động mới" : form.title || "Hoạt động"}</h2>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(e) => set("active", e.target.checked)}
            className="accent-son"
          />
          Hiển thị trên trang chủ
        </label>
      </div>

      <div className="grid gap-6 md:grid-cols-[240px_1fr]">
        <ImageField
          label="Ảnh hoạt động"
          value={form.image}
          onChange={(v) => set("image", v)}
          aspect="aspect-[4/3]"
          hint="Ảnh ngang tỉ lệ 4:3 hiển thị đẹp nhất."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="label">Tên hoạt động *</span>
            <input
              className="input"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="VD: Cooking Class, Đạp xe, Ngâm chân…"
            />
          </label>
          <label>
            <span className="label">Phụ đề ngắn</span>
            <input
              className="input"
              value={form.subtitle}
              onChange={(e) => set("subtitle", e.target.value)}
              placeholder="VD: Cùng vào bếp nấu bữa cơm Huế"
            />
          </label>
          <label>
            <span className="label">Thời lượng</span>
            <input
              className="input"
              value={form.duration}
              onChange={(e) => set("duration", e.target.value)}
              placeholder="VD: 30 phút, 2 – 3 giờ, Tự do"
            />
          </label>
          <label>
            <span className="label">Chi phí</span>
            <input
              className="input"
              value={form.price}
              onChange={(e) => set("price", e.target.value)}
              placeholder="VD: 80.000₫ / lượt, Miễn phí, Liên hệ"
            />
          </label>
          <label className="sm:col-span-2">
            <span className="label">Mô tả</span>
            <textarea
              className="input min-h-24"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button onClick={save} disabled={busy || !form.title.trim()} className="btn btn-primary py-2 text-xs">
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              {isNew ? "Tạo hoạt động" : "Lưu thay đổi"}
            </button>
            {isNew ? (
              <button onClick={onDone} className="btn btn-outline py-2 text-xs">Hủy</button>
            ) : (
              <button onClick={remove} disabled={busy} className="btn py-2 text-xs text-ink-soft hover:text-son">
                <Trash2 className="size-4" /> Xóa
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
