"use client";

import { useEffect, useState } from "react";
import { Loader2, Minus, Plus } from "lucide-react";
import { api, type DailyMenu, type TableBooking } from "@/lib/api";
import { addDays, dayMonth, fullDate, vnd, weekday } from "@/lib/format";
import { BookingSuccess } from "./booking-success";
import { Img } from "./img";

type Slot = { time: string; seatsLeft: number };

export function TableBookingForm({ today, menus, initialDate }: { today: string; menus: DailyMenu[]; initialDate?: string }) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const firstWithMenu = menus.find((m) => m.date >= today)?.date ?? today;
  const [date, setDate] = useState(initialDate && days.includes(initialDate) ? initialDate : firstWithMenu);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState("");
  const [guests, setGuests] = useState(2);
  const [form, setForm] = useState({ name: "", phone: "", note: "" });
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<TableBooking | null>(null);

  const menu = menus.find((m) => m.date === date);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setTime("");
    api<{ slots: Slot[] }>(`/api/dining/slots?date=${date}`)
      .then((r) => alive && setSlots(r.slots))
      .catch(() => alive && setSlots([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [date]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      const { booking } = await api<{ booking: TableBooking }>("/api/bookings/table", {
        method: "POST",
        body: JSON.stringify({ date, time, guests, ...form }),
      });
      setDone(booking);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <BookingSuccess
        code={done.code}
        title="Đã nhận yêu cầu đặt bàn"
        lines={[
          ["Ngày", fullDate(done.date)],
          ["Giờ", done.time],
          ["Set menu", done.menuTitle],
          ["Số khách", `${done.guests} khách × ${vnd(done.pricePerGuest)}`],
          ["Người đặt", `${done.name} · ${done.phone}`],
        ]}
        total={vnd(done.total)}
      />
    );
  }

  const lunch = slots.filter((s) => s.time < "15:00");
  const dinner = slots.filter((s) => s.time >= "15:00");
  const selectedSlot = slots.find((s) => s.time === time);

  return (
    <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-10">
        <section>
          <h2 className="mb-5 font-serif text-2xl"><span className="text-son">01.</span> Chọn ngày</h2>
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2">
            {days.map((d) => {
              const isEven = Number(d.slice(8, 10)) % 2 === 0;
              const active = d === date;
              return (
                <button
                  type="button"
                  key={d}
                  onClick={() => setDate(d)}
                  className={`flex w-16 shrink-0 flex-col items-center border py-3 transition ${
                    active ? "border-son bg-son text-paper" : "border-paper-3 bg-white hover:border-son/50"
                  }`}
                >
                  <span className="text-[10px] font-semibold tracking-widest uppercase opacity-75">{d === today ? "Nay" : weekday(d)}</span>
                  <span className="font-serif text-lg">{dayMonth(d)}</span>
                  <span className={`mt-1 text-[9px] font-semibold ${active ? "text-paper/85" : "text-son"}`}>{isEven ? "Set 2" : "Set 1"}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="mb-5 flex items-center gap-3 font-serif text-2xl">
            <span><span className="text-son">02.</span> Giờ & số khách</span>
            {loading && <Loader2 className="size-4 animate-spin text-son" />}
          </h2>
          {!menu ? (
            <p className="border border-dashed border-paper-3 bg-white/60 p-6 text-ink-soft">
              Ngày {fullDate(date).toLowerCase()} chưa có set menu nên chưa nhận đặt bàn. Vui lòng chọn ngày có đánh dấu “có menu”.
            </p>
          ) : (
            <div className="space-y-6">
              {[["Bữa trưa", lunch], ["Bữa tối", dinner]].map(([label, list]) =>
                (list as Slot[]).length ? (
                  <div key={label as string}>
                    <p className="label">{label as string}</p>
                    <div className="flex flex-wrap gap-2">
                      {(list as Slot[]).map((s) => {
                        const full = s.seatsLeft < guests;
                        return (
                          <button
                            type="button"
                            key={s.time}
                            disabled={full}
                            onClick={() => setTime(s.time)}
                            className={`min-w-20 border px-4 py-2.5 text-sm transition ${
                              time === s.time ? "border-son bg-son text-paper" : "border-paper-3 bg-white hover:border-son/50"
                            } disabled:cursor-not-allowed disabled:opacity-40`}
                            title={`${s.seatsLeft} chỗ trống`}
                          >
                            <span className="font-semibold">{s.time}</span>
                            <span className="block text-[10px] opacity-70">{s.seatsLeft ? `còn ${s.seatsLeft}` : "kín"}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null,
              )}
              <div>
                <p className="label">Số khách</p>
                <div className="inline-flex items-center border border-paper-3 bg-white">
                  <button type="button" className="p-3 hover:text-son" onClick={() => setGuests((g) => Math.max(1, g - 1))} aria-label="Bớt">
                    <Minus className="size-4" />
                  </button>
                  <span className="w-14 text-center font-serif text-xl">{guests}</span>
                  <button type="button" className="p-3 hover:text-son" onClick={() => setGuests((g) => Math.min(30, g + 1))} aria-label="Thêm">
                    <Plus className="size-4" />
                  </button>
                </div>
                {selectedSlot && guests > selectedSlot.seatsLeft && (
                  <p className="mt-2 text-sm text-son">Khung {time} chỉ còn {selectedSlot.seatsLeft} chỗ.</p>
                )}
              </div>
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-5 font-serif text-2xl"><span className="text-son">03.</span> Thông tin liên hệ</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="label">Họ tên *</span>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} />
            </label>
            <label>
              <span className="label">Số điện thoại / Zalo *</span>
              <input className="input" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
            </label>
            <label className="sm:col-span-2">
              <span className="label">Ghi chú</span>
              <textarea className="input min-h-24" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Dị ứng, ăn chay, trẻ em, khách lưu trú phòng nào…" />
            </label>
          </div>
        </section>
      </div>

      <aside className="h-fit lg:sticky lg:top-24">
        <div className="seal-frame bg-white p-2">
          <Img src={menu?.image} alt={menu?.title ?? "Set menu"} className="aspect-[5/7] w-full" label={menu ? "Ảnh set menu sẽ cập nhật" : "Chưa có menu"} />
        </div>
        <div className="mt-6 bg-white p-6 ring-1 ring-paper-3">
          <p className="eyebrow">{fullDate(date)}</p>
          <h3 className="mt-2 font-serif text-2xl">{menu?.title ?? "Chưa có set menu"}</h3>
          {menu && <p className="mt-2 text-sm leading-relaxed text-ink-soft">{menu.description}</p>}
          {menu && (
            <div className="mt-5 flex items-baseline justify-between border-t border-paper-3 pt-5">
              <span className="text-sm text-ink-soft">{guests} khách × {vnd(menu.price)}</span>
              <span className="font-serif text-2xl text-son">{vnd(menu.price * guests)}</span>
            </div>
          )}
          {error && <p className="mt-4 bg-son-50 p-3 text-sm text-son-700">{error}</p>}
          <button
            type="submit"
            className="btn btn-primary mt-6 w-full"
            disabled={sending || !menu || !time || (selectedSlot ? guests > selectedSlot.seatsLeft : true)}
          >
            {sending && <Loader2 className="size-4 animate-spin" />} {time ? `Đặt bàn lúc ${time}` : "Chọn giờ để đặt bàn"}
          </button>
        </div>
      </aside>
    </form>
  );
}
