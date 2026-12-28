"use client";

import { useEffect, useState } from "react";
import { Loader2, Users } from "lucide-react";
import { api, type Room, type RoomBooking } from "@/lib/api";
import { addDays, fullDate, nightsBetween, todayVN, vnd } from "@/lib/format";
import { BookingSuccess } from "./booking-success";
import { Img } from "./img";

export function RoomBookingForm({
  rooms,
  initialRoom,
  checkInTime,
  checkOutTime,
}: {
  rooms: Room[];
  initialRoom?: string;
  checkInTime: string;
  checkOutTime: string;
}) {
  const today = todayVN();
  const [checkIn, setCheckIn] = useState(today);
  const [checkOut, setCheckOut] = useState(addDays(today, 1));
  const [guests, setGuests] = useState(2);
  const [roomId, setRoomId] = useState(rooms.some((r) => r.id === initialRoom) ? initialRoom! : rooms[0]?.id);
  const [availability, setAvailability] = useState<Record<string, boolean>>({});
  const [checking, setChecking] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", note: "" });
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ booking: RoomBooking; room: { name: string } } | null>(null);

  const nights = nightsBetween(checkIn, checkOut);
  const room = rooms.find((r) => r.id === roomId);
  const validDates = nights > 0;

  useEffect(() => {
    if (!validDates) return;
    let alive = true;
    setChecking(true);
    api<{ rooms: { id: string; available: boolean }[] }>(`/api/rooms/availability?checkIn=${checkIn}&checkOut=${checkOut}`)
      .then((r) => alive && setAvailability(Object.fromEntries(r.rooms.map((x) => [x.id, x.available]))))
      .catch(() => alive && setAvailability({}))
      .finally(() => alive && setChecking(false));
    return () => {
      alive = false;
    };
  }, [checkIn, checkOut, validDates]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      const res = await api<{ booking: RoomBooking; room: { name: string } }>("/api/bookings/room", {
        method: "POST",
        body: JSON.stringify({ roomId, checkIn, checkOut, guests, ...form }),
      });
      setDone(res);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  if (done) {
    const b = done.booking;
    return (
      <BookingSuccess
        code={b.code}
        title="Đã nhận yêu cầu đặt phòng"
        lines={[
          ["Phòng", done.room.name],
          ["Nhận phòng", `${fullDate(b.checkIn)} · ${checkInTime}`],
          ["Trả phòng", `${fullDate(b.checkOut)} · ${checkOutTime}`],
          ["Số đêm · khách", `${b.nights} đêm · ${b.guests} khách`],
          ["Người đặt", `${b.name} · ${b.phone}`],
        ]}
        total={vnd(b.total)}
      />
    );
  }

  const roomUnavailable = room && availability[room.id] === false;

  return (
    <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[1fr_360px]">
      <div className="space-y-10">
        <section>
          <h2 className="mb-5 font-serif text-2xl"><span className="text-son">01.</span> Ngày lưu trú</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <label>
              <span className="label">Nhận phòng</span>
              <input
                type="date"
                className="input"
                min={today}
                value={checkIn}
                onChange={(e) => {
                  const v = e.target.value;
                  setCheckIn(v);
                  if (checkOut <= v) setCheckOut(addDays(v, 1));
                }}
                required
              />
            </label>
            <label>
              <span className="label">Trả phòng</span>
              <input type="date" className="input" min={addDays(checkIn, 1)} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} required />
            </label>
            <label>
              <span className="label">Số khách</span>
              <select className="input" value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
                {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} khách</option>)}
              </select>
            </label>
          </div>
        </section>

        <section>
          <h2 className="mb-5 flex items-center gap-3 font-serif text-2xl">
            <span><span className="text-son">02.</span> Chọn phòng</span>
            {checking && <Loader2 className="size-4 animate-spin text-son" />}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {rooms.map((r) => {
              const free = availability[r.id] !== false;
              const fits = guests <= r.capacity;
              const active = r.id === roomId;
              return (
                <button
                  type="button"
                  key={r.id}
                  disabled={!free}
                  onClick={() => setRoomId(r.id)}
                  className={`group overflow-hidden border-2 bg-white text-left transition ${
                    active ? "border-son" : "border-paper-3 hover:border-son/40"
                  } ${!free ? "opacity-50" : ""}`}
                >
                  <Img src={r.images[0]} alt={r.name} className="aspect-[16/10] w-full" />
                  <div className="p-4">
                    <div className="flex items-baseline justify-between">
                      <h3 className="font-serif text-xl">{r.name}</h3>
                      <span className="font-semibold text-son">{vnd(r.price)}</span>
                    </div>
                    <p className="mt-1 flex items-center gap-2 text-xs text-ink-soft">
                      <Users className="size-3.5" /> Tối đa {r.capacity} khách · {r.bed}
                    </p>
                    <p className={`mt-3 text-xs font-semibold ${!free ? "text-son" : !fits ? "text-gold" : "text-emerald-700"}`}>
                      {!free ? "Đã kín trong ngày đã chọn" : !fits ? `Vượt sức chứa (${r.capacity} khách)` : "Còn trống"}
                    </p>
                  </div>
                </button>
              );
            })}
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
              <span className="label">Email</span>
              <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label className="sm:col-span-2">
              <span className="label">Ghi chú</span>
              <textarea className="input min-h-24" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Giờ đến dự kiến, yêu cầu đặc biệt…" />
            </label>
          </div>
        </section>
      </div>

      <aside className="seal-frame h-fit bg-white p-6 lg:sticky lg:top-24">
        <p className="eyebrow">Tóm tắt</p>
        <h3 className="mt-2 font-serif text-2xl">{room?.name ?? "Chưa chọn phòng"}</h3>
        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex justify-between"><dt className="text-ink-soft">Nhận phòng</dt><dd>{validDates ? fullDate(checkIn) : "—"}</dd></div>
          <div className="flex justify-between"><dt className="text-ink-soft">Trả phòng</dt><dd>{validDates ? fullDate(checkOut) : "—"}</dd></div>
          <div className="flex justify-between"><dt className="text-ink-soft">Số đêm</dt><dd>{validDates ? nights : "—"}</dd></div>
          <div className="flex justify-between"><dt className="text-ink-soft">Giá / đêm</dt><dd>{room ? vnd(room.price) : "—"}</dd></div>
        </dl>
        <div className="mt-5 flex items-baseline justify-between border-t border-paper-3 pt-5">
          <span className="text-sm text-ink-soft">Tạm tính</span>
          <span className="font-serif text-3xl text-son">{room && validDates ? vnd(room.price * nights) : "—"}</span>
        </div>
        {error && <p className="mt-4 bg-son-50 p-3 text-sm text-son-700">{error}</p>}
        <button
          type="submit"
          className="btn btn-primary mt-6 w-full"
          disabled={sending || !room || !validDates || roomUnavailable || (room && guests > room.capacity)}
        >
          {sending && <Loader2 className="size-4 animate-spin" />} Gửi yêu cầu đặt phòng
        </button>
        <p className="mt-3 text-center text-xs text-ink-soft">Chưa cần thanh toán lúc này.</p>
      </aside>
    </form>
  );
}
