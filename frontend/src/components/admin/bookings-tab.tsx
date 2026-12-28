"use client";

import { useState } from "react";
import { Check, Phone, Plus, X } from "lucide-react";
import { api, type BookingStatus } from "@/lib/api";
import { STATUS_LABEL, fullDate, vnd } from "@/lib/format";
import { useAdmin } from "./context";
import { CreateRoomBookingModal, CreateTableBookingModal } from "./create-booking-modal";

export function StatusPill({ status }: { status: BookingStatus }) {
  const cls = {
    pending: "bg-gold/15 text-[#7a5a1c]",
    confirmed: "bg-emerald-100 text-emerald-800",
    cancelled: "bg-paper-3 text-ink-soft line-through",
  }[status];
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{STATUS_LABEL[status]}</span>;
}

function useStatusChange(kind: "room" | "table") {
  const { token, reload, notify } = useAdmin();
  return async (id: string, status: BookingStatus) => {
    try {
      await api(`/api/admin/bookings/${kind}/${id}`, { method: "PATCH", body: JSON.stringify({ status }), token });
      notify(status === "confirmed" ? "Đã xác nhận đơn." : status === "cancelled" ? "Đã hủy đơn." : "Đã cập nhật.");
      await reload();
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };
}

function Actions({ status, onChange }: { status: BookingStatus; onChange: (s: BookingStatus) => void }) {
  return (
    <div className="flex justify-end gap-1.5">
      {status !== "confirmed" && (
        <button onClick={() => onChange("confirmed")} className="inline-flex items-center gap-1 rounded-sm bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800">
          <Check className="size-3.5" /> Xác nhận
        </button>
      )}
      {status !== "cancelled" && (
        <button onClick={() => onChange("cancelled")} className="inline-flex items-center gap-1 rounded-sm border border-paper-3 px-2.5 py-1.5 text-xs font-semibold text-ink-soft hover:border-son hover:text-son">
          <X className="size-3.5" /> Hủy
        </button>
      )}
      {status === "cancelled" && (
        <button onClick={() => onChange("pending")} className="rounded-sm border border-paper-3 px-2.5 py-1.5 text-xs text-ink-soft hover:text-son">
          Khôi phục
        </button>
      )}
    </div>
  );
}

const FILTERS: { id: "all" | BookingStatus; label: string }[] = [
  { id: "all", label: "Tất cả" },
  { id: "pending", label: "Chờ xác nhận" },
  { id: "confirmed", label: "Đã xác nhận" },
  { id: "cancelled", label: "Đã hủy" },
];

function FilterBar({ value, onChange, counts }: { value: string; onChange: (v: "all" | BookingStatus) => void; counts: Record<string, number> }) {
  return (
    <div className="mb-5 flex flex-wrap gap-2">
      {FILTERS.map((f) => (
        <button
          key={f.id}
          onClick={() => onChange(f.id)}
          className={`rounded-full border px-4 py-1.5 text-sm ${value === f.id ? "border-son bg-son text-paper" : "border-paper-3 bg-white hover:border-son/50"}`}
        >
          {f.label} <span className="opacity-60">({counts[f.id] ?? 0})</span>
        </button>
      ))}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="border border-dashed border-paper-3 bg-white p-10 text-center text-ink-soft">{text}</p>;
}

export function RoomBookingsTab() {
  const { data } = useAdmin();
  const change = useStatusChange("room");
  const [filter, setFilter] = useState<"all" | BookingStatus>("all");
  const [creating, setCreating] = useState(false);
  const rooms = Object.fromEntries(data.rooms.map((r) => [r.id, r.name]));
  const all = [...data.roomBookings].sort((a, b) => b.checkIn.localeCompare(a.checkIn));
  const list = filter === "all" ? all : all.filter((b) => b.status === filter);
  const counts = { all: all.length, ...Object.fromEntries(FILTERS.slice(1).map((f) => [f.id, all.filter((b) => b.status === f.id).length])) };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="-mb-5"><FilterBar value={filter} onChange={setFilter} counts={counts} /></div>
        <button onClick={() => setCreating(true)} className="btn btn-primary py-2 text-xs">
          <Plus className="size-4" /> Tạo đơn đặt phòng
        </button>
      </div>
      {creating && <CreateRoomBookingModal onClose={() => setCreating(false)} />}
      {!list.length ? (
        <Empty text="Chưa có đơn đặt phòng nào." />
      ) : (
        <div className="overflow-x-auto border border-paper-3 bg-white">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-paper-2 text-left text-xs tracking-wider text-ink-soft uppercase">
              <tr>
                <th className="p-3">Mã / Khách</th>
                <th className="p-3">Phòng</th>
                <th className="p-3">Lưu trú</th>
                <th className="p-3 text-right">Tạm tính</th>
                <th className="p-3">Đã cọc</th>
                <th className="p-3">Trạng thái</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-paper-3">
              {list.map((b) => (
                <tr key={b.id} className="align-top">
                  <td className="p-3">
                    <p className="font-mono text-xs text-son">{b.code}</p>
                    <p className="font-medium">{b.name}</p>
                    <a href={`tel:${b.phone}`} className="flex items-center gap-1 text-xs text-ink-soft hover:text-son"><Phone className="size-3" />{b.phone}</a>
                    {b.note && <p className="mt-1 max-w-56 text-xs text-ink-soft italic">“{b.note}”</p>}
                  </td>
                  <td className="p-3 font-medium">{rooms[b.roomId] ?? b.roomId}</td>
                  <td className="p-3">
                    <p>{fullDate(b.checkIn)}</p>
                    <p className="text-ink-soft">→ {fullDate(b.checkOut)}</p>
                    <p className="text-xs text-ink-soft">{b.nights} đêm · {b.guests} khách</p>
                  </td>
                  <td className="p-3 text-right font-semibold">{vnd(b.total)}</td>
                  <td className="p-3 text-ink-soft">{b.deposit || "—"}</td>
                  <td className="p-3"><StatusPill status={b.status} /></td>
                  <td className="p-3"><Actions status={b.status} onChange={(s) => change(b.id, s)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function TableBookingsTab() {
  const { data } = useAdmin();
  const change = useStatusChange("table");
  const [filter, setFilter] = useState<"all" | BookingStatus>("all");
  const [creating, setCreating] = useState(false);
  const all = [...data.tableBookings].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const list = filter === "all" ? all : all.filter((b) => b.status === filter);
  const counts = { all: all.length, ...Object.fromEntries(FILTERS.slice(1).map((f) => [f.id, all.filter((b) => b.status === f.id).length])) };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="-mb-5"><FilterBar value={filter} onChange={setFilter} counts={counts} /></div>
        <button onClick={() => setCreating(true)} className="btn btn-primary py-2 text-xs">
          <Plus className="size-4" /> Tạo đơn đặt bàn
        </button>
      </div>
      {creating && <CreateTableBookingModal onClose={() => setCreating(false)} />}
      {!list.length ? (
        <Empty text="Chưa có đơn đặt bàn nào." />
      ) : (
        <div className="overflow-x-auto border border-paper-3 bg-white">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-paper-2 text-left text-xs tracking-wider text-ink-soft uppercase">
              <tr>
                <th className="p-3">Mã / Khách</th>
                <th className="p-3">Ngày · Giờ</th>
                <th className="p-3">Set menu</th>
                <th className="p-3 text-right">Tạm tính</th>
                <th className="p-3">Đã cọc</th>
                <th className="p-3">Trạng thái</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-paper-3">
              {list.map((b) => (
                <tr key={b.id} className="align-top">
                  <td className="p-3">
                    <p className="font-mono text-xs text-son">{b.code}</p>
                    <p className="font-medium">{b.name}</p>
                    <a href={`tel:${b.phone}`} className="flex items-center gap-1 text-xs text-ink-soft hover:text-son"><Phone className="size-3" />{b.phone}</a>
                    {b.note && <p className="mt-1 max-w-56 text-xs text-ink-soft italic">“{b.note}”</p>}
                  </td>
                  <td className="p-3">
                    <p>{fullDate(b.date)}</p>
                    <p className="font-semibold">{b.time} · {b.guests} khách</p>
                  </td>
                  <td className="p-3">{b.menuTitle}</td>
                  <td className="p-3 text-right font-semibold">{vnd(b.total)}</td>
                  <td className="p-3 text-ink-soft">{b.deposit || "—"}</td>
                  <td className="p-3"><StatusPill status={b.status} /></td>
                  <td className="p-3"><Actions status={b.status} onChange={(s) => change(b.id, s)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
