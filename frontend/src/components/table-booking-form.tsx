"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Minus, Plus } from "lucide-react";
import { api, type DailyMenu, type SetMenus, type TableBooking } from "@/lib/api";
import { fullDate, vnd } from "@/lib/format";
import { BookingSuccess } from "./booking-success";
import { Img } from "./img";

type Slot = { time: string; seatsLeft: number };

const DOW = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function shiftMonth(ym: string, dir: -1 | 1): string {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + dir, 1)).toISOString().slice(0, 7);
}

function monthCells(ym: string): (string | null)[] {
  const [y, m] = ym.split("-").map(Number);
  const firstDow = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // T2 = 0
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: firstDow }, () => null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(`${ym}-${String(d).padStart(2, "0")}`);
  }
  return cells;
}

function isValidIso(v?: string): v is string {
  return Boolean(v && /^\d{4}-\d{2}-\d{2}$/.test(v));
}

export function TableBookingForm({
  today,
  setMenus,
  initialDate,
}: {
  today: string;
  setMenus: SetMenus;
  initialDate?: string;
}) {
  const startDate = isValidIso(initialDate) && initialDate >= today ? initialDate : today;
  const [date, setDate] = useState(startDate);
  const [month, setMonth] = useState(startDate.slice(0, 7));
  const [menu, setMenu] = useState<DailyMenu>(() => ({
    date: startDate,
    ...(Number(startDate.slice(8, 10)) % 2 === 0 ? setMenus.even : setMenus.odd),
  }));
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState("");
  const [guests, setGuests] = useState(2);
  const [form, setForm] = useState({ name: "", phone: "", note: "" });
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<TableBooking | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setTime("");
    // Cập nhật ngay preview theo chẵn/lẻ để không bị nháy trước khi API trả về
    const isEven = Number(date.slice(8, 10)) % 2 === 0;
    setMenu({ date, ...(isEven ? setMenus.even : setMenus.odd) });

    api<{ menu: DailyMenu | null; slots: Slot[] }>(`/api/dining/slots?date=${date}`)
      .then((r) => {
        if (!alive) return;
        if (r.menu) setMenu(r.menu);
        setSlots(r.slots);
      })
      .catch(() => alive && setSlots([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [date, setMenus]);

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
  const cells = monthCells(month);
  const [ymYear, ymMonth] = month.split("-");
  const todayMonth = today.slice(0, 7);
  const canPrevMonth = month > todayMonth;

  return (
    <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-10">
        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-2xl">
              <span className="text-son">01.</span> Chọn ngày
            </h2>
            <div className="flex items-center gap-3 text-xs text-ink-soft">
              <span><b>S1</b>: Set 1 (ngày lẻ)</span>
              <span>·</span>
              <span><b>S2</b>: Set 2 (ngày chẵn)</span>
            </div>
          </div>

          <div className="border border-paper-3 bg-white p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <button
                type="button"
                disabled={!canPrevMonth}
                onClick={() => setMonth((m) => shiftMonth(m, -1))}
                aria-label="Tháng trước"
                className="grid size-9 place-items-center border border-paper-3 text-ink transition hover:border-son hover:text-son disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronLeft className="size-4" />
              </button>
              <p className="font-serif text-xl">
                Tháng {Number(ymMonth)} / {ymYear}
              </p>
              <button
                type="button"
                onClick={() => setMonth((m) => shiftMonth(m, 1))}
                aria-label="Tháng sau"
                className="grid size-9 place-items-center border border-paper-3 text-ink transition hover:border-son hover:text-son"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold tracking-wider text-ink-soft uppercase">
              {DOW.map((d) => (
                <div key={d} className="py-1.5">{d}</div>
              ))}
            </div>

            <div className="mt-1 grid grid-cols-7 gap-1">
              {cells.map((iso, idx) => {
                if (!iso) return <div key={`e-${idx}`} />;
                const past = iso < today;
                const active = iso === date;
                const isToday = iso === today;
                const dayNum = Number(iso.slice(8, 10));
                const isEven = dayNum % 2 === 0;
                return (
                  <button
                    type="button"
                    key={iso}
                    disabled={past}
                    onClick={() => setDate(iso)}
                    className={`flex flex-col items-center justify-center border py-2 transition sm:py-2.5 ${
                      active
                        ? "border-son bg-son text-paper"
                        : past
                          ? "cursor-not-allowed border-transparent bg-paper-2/50 text-ink-soft/40"
                          : isToday
                            ? "border-son/60 bg-son-50/60 text-ink hover:border-son"
                            : "border-paper-3/70 bg-white text-ink hover:border-son/60"
                    }`}
                  >
                    <span className="font-serif text-base leading-none sm:text-lg">{dayNum}</span>
                    <span
                      className={`mt-1 text-[9px] font-semibold leading-none ${
                        active ? "text-paper/85" : past ? "opacity-40" : "text-son"
                      }`}
                    >
                      {isEven ? "S2" : "S1"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section>
          <h2 className="mb-5 flex items-center gap-3 font-serif text-2xl">
            <span><span className="text-son">02.</span> Giờ & số khách</span>
            {loading && <Loader2 className="size-4 animate-spin text-son" />}
          </h2>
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
          <Img src={menu.image} alt={menu.title} className="aspect-[5/7] w-full" label="Ảnh set menu sẽ cập nhật" />
        </div>
        <div className="mt-6 bg-white p-6 ring-1 ring-paper-3">
          <p className="eyebrow">{fullDate(date)}</p>
          <h3 className="mt-2 font-serif text-2xl">{menu.title}</h3>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">{menu.description}</p>
          <div className="mt-5 flex items-baseline justify-between border-t border-paper-3 pt-5">
            <span className="text-sm text-ink-soft">{guests} khách × {vnd(menu.price)}</span>
            <span className="font-serif text-2xl text-son">{vnd(menu.price * guests)}</span>
          </div>
          {error && <p className="mt-4 bg-son-50 p-3 text-sm text-son-700">{error}</p>}
          <button
            type="submit"
            className="btn btn-primary mt-6 w-full"
            disabled={sending || !time || (selectedSlot ? guests > selectedSlot.seatsLeft : true)}
          >
            {sending && <Loader2 className="size-4 animate-spin" />} {time ? `Đặt bàn lúc ${time}` : "Chọn giờ để đặt bàn"}
          </button>
        </div>
      </aside>
    </form>
  );
}
