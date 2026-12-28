"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { fullDate, vnd } from "@/lib/format";
import { Img } from "../img";
import type { TabId } from "./admin-app";
import { StatusPill } from "./bookings-tab";
import { useAdmin } from "./context";
import { CreateRoomBookingModal, CreateTableBookingModal } from "./create-booking-modal";

export function DashboardTab({ goTo }: { goTo: (t: TabId) => void }) {
  const { data } = useAdmin();
  const [modal, setModal] = useState<"room" | "table" | null>(null);
  const { today } = data;
  const rooms = Object.fromEntries(data.rooms.map((r) => [r.id, r.name]));
  const active = (s: string) => s !== "cancelled";

  const pendingRooms = data.roomBookings.filter((b) => b.status === "pending");
  const pendingTables = data.tableBookings.filter((b) => b.status === "pending");
  const staying = data.roomBookings.filter((b) => active(b.status) && b.checkIn <= today && b.checkOut > today);
  const todayTables = data.tableBookings.filter((b) => active(b.status) && b.date === today).sort((a, b) => a.time.localeCompare(b.time));
  const isEvenToday = Number(today.slice(8, 10)) % 2 === 0;
  const todayMenu = data.menus.find((m) => m.date === today) ?? (isEvenToday ? data.setMenus.even : data.setMenus.odd);
  const guestsToday = todayTables.reduce((s, b) => s + b.guests, 0);

  const stats = [
    { label: "Đơn phòng chờ xác nhận", value: pendingRooms.length, tab: "room-bookings" as TabId },
    { label: "Đơn bàn chờ xác nhận", value: pendingTables.length, tab: "table-bookings" as TabId },
    { label: "Phòng có khách hôm nay", value: `${staying.length}/${data.rooms.length}`, tab: "room-bookings" as TabId },
    { label: "Khách ăn hôm nay", value: guestsToday, tab: "table-bookings" as TabId },
  ];

  return (
    <div className="space-y-8">
      <div className="-mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-ink-soft">{fullDate(today)}</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setModal("room")} className="btn btn-primary py-2 text-xs">
            <Plus className="size-4" /> Tạo đơn phòng
          </button>
          <button onClick={() => setModal("table")} className="btn btn-outline py-2 text-xs">
            <Plus className="size-4" /> Tạo đơn bàn
          </button>
        </div>
      </div>
      {modal === "room" && <CreateRoomBookingModal onClose={() => setModal(null)} />}
      {modal === "table" && <CreateTableBookingModal onClose={() => setModal(null)} />}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <button key={s.label} onClick={() => goTo(s.tab)} className="border border-paper-3 bg-white p-5 text-left transition hover:border-son">
            <p className="font-serif text-4xl text-son">{s.value}</p>
            <p className="mt-1 text-sm text-ink-soft">{s.label}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="border border-paper-3 bg-white">
          <h2 className="border-b border-paper-3 p-4 font-serif text-xl">Bàn ăn hôm nay</h2>
          {todayTables.length ? (
            <ul className="divide-y divide-paper-3">
              {todayTables.map((b) => (
                <li key={b.id} className="flex items-center gap-4 p-4 text-sm">
                  <span className="w-14 font-serif text-lg text-son">{b.time}</span>
                  <span className="flex-1">
                    <b>{b.name}</b> · {b.guests} khách
                    {b.note && <span className="block text-xs text-ink-soft italic">“{b.note}”</span>}
                  </span>
                  <span className="text-ink-soft">{vnd(b.total)}</span>
                  <StatusPill status={b.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-6 text-sm text-ink-soft">Chưa có bàn nào cho hôm nay.</p>
          )}

          <h2 className="border-y border-paper-3 p-4 font-serif text-xl">Khách đang lưu trú</h2>
          {staying.length ? (
            <ul className="divide-y divide-paper-3">
              {staying.map((b) => (
                <li key={b.id} className="flex items-center gap-4 p-4 text-sm">
                  <span className="w-24 font-semibold">{rooms[b.roomId]}</span>
                  <span className="flex-1"><b>{b.name}</b> · {b.phone}</span>
                  <span className="text-ink-soft">đến {fullDate(b.checkOut)}</span>
                  <StatusPill status={b.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-6 text-sm text-ink-soft">Hôm nay không có khách lưu trú.</p>
          )}
        </div>

        <div className="h-fit border border-paper-3 bg-white p-4">
          <p className="label">Set menu hôm nay ({isEvenToday ? "Ngày chẵn" : "Ngày lẻ"})</p>
          <Img src={todayMenu.image} alt="" className="aspect-[5/7] w-full" label="Chưa có ảnh menu" />
          <p className="mt-3 font-serif text-xl">{todayMenu.title}</p>
          <p className="text-son">{vnd(todayMenu.price)} / khách</p>
          <button onClick={() => goTo("menus")} className="btn btn-outline mt-4 w-full py-2 text-xs">Quản lý menu</button>
        </div>
      </div>
    </div>
  );
}
