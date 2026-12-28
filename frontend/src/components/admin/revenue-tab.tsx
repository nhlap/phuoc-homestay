"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, dayMonth, fullDate, vnd } from "@/lib/format";
import { useAdmin } from "./context";

type Range = "week" | "month" | "year";

function getPeriod(range: Range, anchor: string): { start: string; end: string; label: string } {
  const [y, m, d] = anchor.split("-").map(Number);
  if (range === "week") {
    const dt = new Date(Date.UTC(y, m - 1, d));
    const dow = (dt.getUTCDay() + 6) % 7; // Monday = 0
    const start = addDays(anchor, -dow);
    const end = addDays(start, 6);
    return { start, end, label: `${dayMonth(start)} – ${dayMonth(end)}/${end.slice(0, 4)}` };
  }
  if (range === "month") {
    const start = `${anchor.slice(0, 7)}-01`;
    const end = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
    return { start, end, label: `Tháng ${m}/${y}` };
  }
  return { start: `${y}-01-01`, end: `${y}-12-31`, label: `Năm ${y}` };
}

function shiftAnchor(range: Range, anchor: string, dir: -1 | 1): string {
  const [y, m, d] = anchor.split("-").map(Number);
  if (range === "week") return addDays(anchor, dir * 7);
  if (range === "month") return new Date(Date.UTC(y, m - 1 + dir, 1)).toISOString().slice(0, 10);
  return new Date(Date.UTC(y + dir, 0, 1)).toISOString().slice(0, 10);
}

export function RevenueTab() {
  const { data } = useAdmin();
  const [range, setRange] = useState<Range>("month");
  const [anchor, setAnchor] = useState(data.today);

  const rooms = Object.fromEntries(data.rooms.map((r) => [r.id, r.name]));
  const period = getPeriod(range, anchor);

  // Chỉ tính các đơn đã xác nhận HOÀN THÀNH vào doanh thu
  const completedRooms = data.roomBookings.filter(
    (b) => b.status === "completed" && b.checkOut >= period.start && b.checkOut <= period.end,
  );
  const completedTables = data.tableBookings.filter(
    (b) => b.status === "completed" && b.date >= period.start && b.date <= period.end,
  );
  const periodExpenses = data.expenses.filter((e) => e.date >= period.start && e.date <= period.end);

  const roomRevenue = completedRooms.reduce((s, b) => s + b.total + (b.extraFee ?? 0), 0);
  const tableRevenue = completedTables.reduce((s, b) => s + b.total + (b.extraFee ?? 0), 0);
  const totalRevenue = roomRevenue + tableRevenue;
  const totalExpenses = periodExpenses.reduce((s, e) => s + e.amount, 0);
  const netProfit = totalRevenue - totalExpenses;

  // Dữ liệu biểu đồ cột theo ngày (tuần/tháng) hoặc theo tháng (năm)
  type Bucket = { key: string; label: string; revenue: number; expense: number };
  const buckets: Bucket[] = [];
  if (range === "year") {
    const year = period.start.slice(0, 4);
    for (let m = 1; m <= 12; m++) {
      const key = `${year}-${String(m).padStart(2, "0")}`;
      buckets.push({ key, label: `T${m}`, revenue: 0, expense: 0 });
    }
  } else {
    let cur = period.start;
    while (cur <= period.end) {
      buckets.push({ key: cur, label: cur.slice(8, 10), revenue: 0, expense: 0 });
      cur = addDays(cur, 1);
    }
  }

  const bucketMap = Object.fromEntries(buckets.map((b) => [b.key, b]));
  const keyOf = (iso: string) => (range === "year" ? iso.slice(0, 7) : iso);

  for (const b of completedRooms) {
    const hit = bucketMap[keyOf(b.checkOut)];
    if (hit) hit.revenue += b.total + (b.extraFee ?? 0);
  }
  for (const b of completedTables) {
    const hit = bucketMap[keyOf(b.date)];
    if (hit) hit.revenue += b.total + (b.extraFee ?? 0);
  }
  for (const e of periodExpenses) {
    const hit = bucketMap[keyOf(e.date)];
    if (hit) hit.expense += e.amount;
  }

  const maxVal = Math.max(1, ...buckets.map((b) => Math.max(b.revenue, b.expense)));

  type Row = {
    id: string;
    code: string;
    kind: "Đặt bàn" | "Đặt phòng";
    guest: string;
    detail: string;
    date: string;
    base: number;
    extra: number;
    extraNote?: string;
    total: number;
  };

  const rows: Row[] = [
    ...completedTables.map((b) => ({
      id: b.id,
      code: b.code,
      kind: "Đặt bàn" as const,
      guest: b.name,
      detail: `${b.menuTitle} · ${b.guests} khách (${b.time})`,
      date: b.date,
      base: b.total,
      extra: b.extraFee ?? 0,
      extraNote: b.extraNote,
      total: b.total + (b.extraFee ?? 0),
    })),
    ...completedRooms.map((b) => ({
      id: b.id,
      code: b.code,
      kind: "Đặt phòng" as const,
      guest: b.name,
      detail: `${rooms[b.roomId] ?? b.roomId} · ${b.nights} đêm`,
      date: b.checkOut,
      base: b.total,
      extra: b.extraFee ?? 0,
      extraNote: b.extraNote,
      total: b.total + (b.extraFee ?? 0),
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex border border-paper-3 bg-white p-1">
          {([
            ["week", "Tuần"],
            ["month", "Tháng"],
            ["year", "Năm"],
          ] as const).map(([r, label]) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`px-4 py-1.5 text-sm font-semibold transition ${
                range === r ? "bg-son text-paper" : "text-ink-soft hover:text-son"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-2 border border-paper-3 bg-white p-1">
          <button
            type="button"
            onClick={() => setAnchor((a) => shiftAnchor(range, a, -1))}
            className="grid size-8 place-items-center hover:text-son"
            aria-label="Kỳ trước"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="min-w-36 text-center text-sm font-semibold">{period.label}</span>
          <button
            type="button"
            onClick={() => setAnchor((a) => shiftAnchor(range, a, 1))}
            className="grid size-8 place-items-center hover:text-son"
            aria-label="Kỳ sau"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      <p className="text-xs text-ink-soft">
        Doanh thu chỉ ghi nhận các đơn đặt bàn và đặt phòng đã bấm <b>Hoàn thành</b> (đã cộng chi phí phát sinh).
      </p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="border border-paper-3 bg-white p-5">
          <p className="text-xs font-semibold tracking-wider text-ink-soft uppercase">Tổng doanh thu</p>
          <p className="mt-2 font-serif text-2xl text-son">{vnd(totalRevenue)}</p>
          <p className="mt-1 text-xs text-ink-soft">{rows.length} đơn hoàn thành</p>
        </div>
        <div className="border border-paper-3 bg-white p-5">
          <p className="text-xs font-semibold tracking-wider text-ink-soft uppercase">Đặt bàn ăn</p>
          <p className="mt-2 font-serif text-2xl text-ink">{vnd(tableRevenue)}</p>
          <p className="mt-1 text-xs text-ink-soft">{completedTables.length} đơn</p>
        </div>
        <div className="border border-paper-3 bg-white p-5">
          <p className="text-xs font-semibold tracking-wider text-ink-soft uppercase">Đặt phòng</p>
          <p className="mt-2 font-serif text-2xl text-ink">{vnd(roomRevenue)}</p>
          <p className="mt-1 text-xs text-ink-soft">{completedRooms.length} đơn</p>
        </div>
        <div className="border border-paper-3 bg-white p-5">
          <p className="text-xs font-semibold tracking-wider text-ink-soft uppercase">Tổng chi phí</p>
          <p className="mt-2 font-serif text-2xl text-[#7a5a1c]">{vnd(totalExpenses)}</p>
          <p className="mt-1 text-xs text-ink-soft">{periodExpenses.length} khoản chi</p>
        </div>
        <div className="border border-paper-3 bg-white p-5">
          <p className="text-xs font-semibold tracking-wider text-ink-soft uppercase">Lợi nhuận ròng</p>
          <p className={`mt-2 font-serif text-2xl ${netProfit >= 0 ? "text-emerald-700" : "text-son"}`}>
            {vnd(netProfit)}
          </p>
          <p className="mt-1 text-xs text-ink-soft">Doanh thu − Chi phí</p>
        </div>
      </div>

      {/* Biểu đồ doanh thu & chi phí */}
      <section className="border border-paper-3 bg-white p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-xl">Biểu đồ Doanh thu & Chi phí</h2>
          <div className="flex items-center gap-4 text-xs text-ink-soft">
            <span className="flex items-center gap-1.5"><span className="size-2.5 bg-son" /> Doanh thu</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 bg-gold" /> Chi phí</span>
          </div>
        </div>
        <div className="flex h-48 items-end gap-1 overflow-x-auto border-b border-paper-3 pt-4 pb-2">
          {buckets.map((b) => (
            <div key={b.key} className="group flex min-w-5 flex-1 flex-col items-center gap-1">
              <div className="flex h-36 w-full items-end justify-center gap-0.5">
                <div
                  title={`${b.key} · Doanh thu: ${vnd(b.revenue)}`}
                  style={{ height: `${b.revenue ? Math.max(4, Math.round((b.revenue / maxVal) * 100)) : 0}%` }}
                  className="w-2.5 bg-son transition-all"
                />
                <div
                  title={`${b.key} · Chi phí: ${vnd(b.expense)}`}
                  style={{ height: `${b.expense ? Math.max(4, Math.round((b.expense / maxVal) * 100)) : 0}%` }}
                  className="w-2.5 bg-gold transition-all"
                />
              </div>
              <span className="text-[10px] text-ink-soft">{b.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Danh sách đơn hoàn thành */}
      <section className="border border-paper-3 bg-white">
        <h2 className="border-b border-paper-3 p-4 font-serif text-xl">Chi tiết đơn hoàn thành ({rows.length})</h2>
        {!rows.length ? (
          <p className="p-8 text-center text-sm text-ink-soft">
            Chưa có đơn hoàn thành nào trong {period.label.toLowerCase()}. Vào <b>Đơn đặt bàn</b> hoặc <b>Đơn đặt phòng</b> bấm <b>Hoàn thành</b> để ghi nhận doanh thu.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-sm">
              <thead className="bg-paper-2 text-left text-xs tracking-wider text-ink-soft uppercase">
                <tr>
                  <th className="p-3">Ngày</th>
                  <th className="p-3">Mã / Loại</th>
                  <th className="p-3">Khách · Chi tiết</th>
                  <th className="p-3 text-right">Giá gốc</th>
                  <th className="p-3 text-right">Phát sinh</th>
                  <th className="p-3 text-right">Tổng thu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paper-3">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="p-3 whitespace-nowrap">{fullDate(r.date)}</td>
                    <td className="p-3">
                      <span className="font-mono text-xs text-son">{r.code}</span>
                      <span className="block text-xs text-ink-soft">{r.kind}</span>
                    </td>
                    <td className="p-3">
                      <p className="font-medium">{r.guest}</p>
                      <p className="text-xs text-ink-soft">{r.detail}</p>
                      {r.extraNote && <p className="text-xs text-ink-soft italic">Phát sinh: {r.extraNote}</p>}
                    </td>
                    <td className="p-3 text-right">{vnd(r.base)}</td>
                    <td className="p-3 text-right text-son">{r.extra ? `+${vnd(r.extra)}` : "—"}</td>
                    <td className="p-3 text-right font-semibold">{vnd(r.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
