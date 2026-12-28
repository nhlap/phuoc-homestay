"use client";

import { useState } from "react";
import { Loader2, X } from "lucide-react";
import { api } from "@/lib/api";
import { addDays, nightsBetween, vnd } from "@/lib/format";
import { useAdmin } from "./context";

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4" onClick={onClose}>
      <div
        className="rise max-h-[90vh] w-full max-w-lg overflow-y-auto border border-paper-3 bg-paper p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between border-b border-paper-3 pb-3">
          <h2 className="font-serif text-2xl">{title}</h2>
          <button type="button" onClick={onClose} className="p-1 text-ink-soft hover:text-son" aria-label="Đóng">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function CreateRoomBookingModal({ onClose }: { onClose: () => void }) {
  const { data, token, reload, notify } = useAdmin();
  const [roomId, setRoomId] = useState(data.rooms[0]?.id ?? "");
  const [checkIn, setCheckIn] = useState(data.today);
  const [checkOut, setCheckOut] = useState(addDays(data.today, 1));
  const [guests, setGuests] = useState(2);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [deposit, setDeposit] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"confirmed" | "pending">("confirmed");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const room = data.rooms.find((r) => r.id === roomId);
  const nights = nightsBetween(checkIn, checkOut);
  const total = room && nights > 0 ? room.price * nights : 0;

  const hasOverlap = data.roomBookings.some(
    (b) => b.roomId === roomId && b.status !== "cancelled" && checkIn < b.checkOut && b.checkIn < checkOut,
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/api/admin/bookings/room", {
        method: "POST",
        token,
        body: JSON.stringify({ roomId, checkIn, checkOut, guests, name, phone, email, deposit, note, status }),
      });
      notify("Đã tạo đơn đặt phòng.");
      await reload();
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Tạo đơn đặt phòng" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className="label">Phòng *</span>
            <select className="input" value={roomId} onChange={(e) => setRoomId(e.target.value)} required>
              {data.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} · {vnd(r.price)}/đêm (tối đa {r.capacity} khách)
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Nhận phòng *</span>
            <input
              type="date"
              className="input"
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
            <span className="label">Trả phòng *</span>
            <input type="date" className="input" min={addDays(checkIn, 1)} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} required />
          </label>
          <label>
            <span className="label">Số khách</span>
            <input type="number" className="input" min={1} max={10} value={guests} onChange={(e) => setGuests(Number(e.target.value))} required />
          </label>
          <label>
            <span className="label">Trạng thái</span>
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value as "confirmed" | "pending")}>
              <option value="confirmed">Đã xác nhận</option>
              <option value="pending">Chờ xác nhận</option>
            </select>
          </label>
          <label>
            <span className="label">Tên khách *</span>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label>
            <span className="label">Số điện thoại / Zalo *</span>
            <input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </label>
          <label>
            <span className="label">Email</span>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>
            <span className="label">Đã cọc</span>
            <input className="input" value={deposit} onChange={(e) => setDeposit(e.target.value)} placeholder="VD: 500k CK, Đã cọc 50%…" />
          </label>
          <label className="sm:col-span-2">
            <span className="label">Ghi chú</span>
            <textarea className="input min-h-20" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nguồn khách (Zalo, gọi điện, khách vãng lai…), yêu cầu đặc biệt" />
          </label>
        </div>

        {hasOverlap && (
          <p className="bg-son-50 p-3 text-sm text-son-700">
            {room?.name} đang có đơn khác trùng khoảng ngày này.
          </p>
        )}

        <div className="flex items-baseline justify-between border-t border-paper-3 pt-4">
          <span className="text-sm text-ink-soft">{nights > 0 ? `${nights} đêm` : "Ngày không hợp lệ"}</span>
          <span className="font-serif text-2xl text-son">{vnd(total)}</span>
        </div>

        {error && <p className="bg-son-50 p-3 text-sm text-son-700">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn btn-outline py-2 text-xs">Hủy</button>
          <button type="submit" disabled={busy || nights <= 0 || hasOverlap} className="btn btn-primary py-2 text-xs">
            {busy && <Loader2 className="size-4 animate-spin" />} Tạo đơn phòng
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function CreateTableBookingModal({ onClose }: { onClose: () => void }) {
  const { data, token, reload, notify } = useAdmin();
  const [date, setDate] = useState(data.today);
  const [time, setTime] = useState(data.settings.diningTimes[0] ?? "18:00");
  const [guests, setGuests] = useState(2);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [deposit, setDeposit] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"confirmed" | "pending">("confirmed");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isEven = Number(date.slice(8, 10)) % 2 === 0;
  const menu = data.menus.find((m) => m.date === date) ?? (isEven ? data.setMenus.even : data.setMenus.odd);
  const taken = data.tableBookings
    .filter((b) => b.date === date && b.time === time && b.status !== "cancelled")
    .reduce((s, b) => s + b.guests, 0);
  const left = Math.max(0, data.settings.seatsPerSlot - taken);
  const unitPrice = menu.price;
  const total = unitPrice * guests;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/api/admin/bookings/table", {
        method: "POST",
        token,
        body: JSON.stringify({ date, time, guests, name, phone, deposit, note, status }),
      });
      notify("Đã tạo đơn đặt bàn.");
      await reload();
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Tạo đơn đặt bàn" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="label">Ngày *</span>
            <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label>
            <span className="label">Giờ *</span>
            <select className="input" value={time} onChange={(e) => setTime(e.target.value)} required>
              {data.settings.diningTimes.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Số khách *</span>
            <input type="number" className="input" min={1} max={100} value={guests} onChange={(e) => setGuests(Number(e.target.value))} required />
            <span className={`mt-1 block text-xs ${guests > left ? "text-son" : "text-ink-soft"}`}>
              Khung {time} còn {left}/{data.settings.seatsPerSlot} chỗ{guests > left ? " (vượt sức chứa mặc định)" : ""}
            </span>
          </label>
          <label>
            <span className="label">Trạng thái</span>
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value as "confirmed" | "pending")}>
              <option value="confirmed">Đã xác nhận</option>
              <option value="pending">Chờ xác nhận</option>
            </select>
          </label>
        </div>

        <div className="border border-paper-3 bg-white p-3 text-sm">
          <p className="text-xs font-semibold tracking-wider text-son uppercase">
            Set menu ({isEven ? "Ngày chẵn" : "Ngày lẻ"})
          </p>
          <p className="mt-1 font-serif text-lg">{menu.title} · <span className="text-son">{vnd(menu.price)}/khách</span></p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="label">Tên khách *</span>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label>
            <span className="label">Số điện thoại / Zalo *</span>
            <input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </label>
          <label className="sm:col-span-2">
            <span className="label">Đã cọc</span>
            <input className="input" value={deposit} onChange={(e) => setDeposit(e.target.value)} placeholder="VD: 200k CK, Đã cọc 50%…" />
          </label>
          <label className="sm:col-span-2">
            <span className="label">Ghi chú</span>
            <textarea className="input min-h-20" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Khách ở Đông Phòng, dị ứng, ăn chay, trẻ em…" />
          </label>
        </div>

        <div className="flex items-baseline justify-between border-t border-paper-3 pt-4">
          <span className="text-sm text-ink-soft">{guests} khách × {vnd(unitPrice)}</span>
          <span className="font-serif text-2xl text-son">{vnd(total)}</span>
        </div>

        {error && <p className="bg-son-50 p-3 text-sm text-son-700">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn btn-outline py-2 text-xs">Hủy</button>
          <button type="submit" disabled={busy} className="btn btn-primary py-2 text-xs">
            {busy && <Loader2 className="size-4 animate-spin" />} Tạo đơn bàn
          </button>
        </div>
      </form>
    </Modal>
  );
}
