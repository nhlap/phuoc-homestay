"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, X } from "lucide-react";
import { api } from "@/lib/api";
import { formatVndInput, parseVndInput, vnd } from "@/lib/format";
import { useAdmin } from "./context";

export interface CompletableBooking {
  kind: "room" | "table";
  id: string;
  code: string;
  guestName: string;
  summary: string;
  baseTotal: number;
  deposit?: string;
  extraFee?: number;
  extraNote?: string;
}

export function CompleteBookingModal({ booking, onClose }: { booking: CompletableBooking; onClose: () => void }) {
  const { token, reload, notify } = useAdmin();
  const [extraText, setExtraText] = useState(booking.extraFee ? formatVndInput(String(booking.extraFee)) : "");
  const [extraNote, setExtraNote] = useState(booking.extraNote ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const extraFee = parseVndInput(extraText);
  const grandTotal = booking.baseTotal + extraFee;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api(`/api/admin/bookings/${booking.kind}/${booking.id}/complete`, {
        method: "POST",
        token,
        body: JSON.stringify({ extraFee, extraNote }),
      });
      notify(`Đã xác nhận hoàn thành đơn ${booking.code} và cộng ${vnd(grandTotal)} vào doanh thu.`);
      await reload();
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4" onClick={onClose}>
      <div
        className="rise w-full max-w-md border border-paper-3 bg-paper p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-paper-3 pb-3">
          <div>
            <p className="eyebrow">Xác nhận hoàn thành đơn</p>
            <h2 className="mt-1 font-serif text-2xl">{booking.code} · {booking.guestName}</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-ink-soft hover:text-son" aria-label="Đóng">
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div className="border border-paper-3 bg-white p-3.5 text-sm">
            <p className="font-medium text-ink">{booking.summary}</p>
            <div className="mt-2 flex justify-between text-ink-soft">
              <span>Giá đơn gốc</span>
              <span className="font-semibold text-ink">{vnd(booking.baseTotal)}</span>
            </div>
            {booking.deposit && (
              <div className="mt-1 flex justify-between text-ink-soft">
                <span>Đã cọc</span>
                <span>{booking.deposit}</span>
              </div>
            )}
          </div>

          <label className="block">
            <span className="label">Chi phí phát sinh (VNĐ)</span>
            <input
              type="text"
              inputMode="numeric"
              className="input"
              value={extraText}
              onChange={(e) => setExtraText(formatVndInput(e.target.value))}
              placeholder="0 (VD: 150.000)"
            />
            <span className="mt-1 block text-xs text-ink-soft">
              Nhập số tiền phát sinh (đồ uống, gọi thêm món, ngâm chân…) để cộng vào tổng đơn.
            </span>
          </label>

          <label className="block">
            <span className="label">Ghi chú phát sinh</span>
            <input
              type="text"
              className="input"
              value={extraNote}
              onChange={(e) => setExtraNote(e.target.value)}
              placeholder="VD: 2 nước suối, 1 ngâm chân thảo dược"
            />
          </label>

          <div className="flex items-baseline justify-between border-y border-paper-3 bg-son-50/60 px-4 py-3">
            <div>
              <p className="text-xs font-semibold tracking-wider text-ink-soft uppercase">Tổng ghi nhận doanh thu</p>
              {extraFee > 0 && (
                <p className="text-xs text-ink-soft">
                  {vnd(booking.baseTotal)} + {vnd(extraFee)} phát sinh
                </p>
              )}
            </div>
            <span className="font-serif text-2xl text-son">{vnd(grandTotal)}</span>
          </div>

          {error && <p className="bg-son-50 p-3 text-sm text-son-700">{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="btn btn-outline py-2 text-xs">
              Hủy
            </button>
            <button type="submit" disabled={busy} className="btn btn-primary py-2 text-xs">
              {busy ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
              Xác nhận hoàn thành
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
