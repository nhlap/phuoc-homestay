"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Plus, Trash2, X } from "lucide-react";
import { api, type ExpenseCategory } from "@/lib/api";
import { EXPENSE_CATEGORY_LABELS, formatVndInput, fullDate, parseVndInput, vnd } from "@/lib/format";
import { useAdmin } from "./context";

const CATEGORIES = Object.keys(EXPENSE_CATEGORY_LABELS) as ExpenseCategory[];

function shiftMonth(ym: string, dir: -1 | 1): string {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + dir, 1)).toISOString().slice(0, 7);
}

function monthLabel(ym: string): string {
  const [y, m] = ym.split("-");
  return `Tháng ${Number(m)}/${y}`;
}

export function ExpensesTab() {
  const { data, token, reload, notify } = useAdmin();
  const [month, setMonth] = useState(data.today.slice(0, 7));
  const [catFilter, setCatFilter] = useState<"ALL" | ExpenseCategory>("ALL");
  const [open, setOpen] = useState(false);

  // Form state
  const [category, setCategory] = useState<ExpenseCategory>("MARKET");
  const [amountText, setAmountText] = useState("");
  const [date, setDate] = useState(data.today);
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const monthItems = data.expenses.filter((e) => e.date.startsWith(month));
  const filtered = catFilter === "ALL" ? monthItems : monthItems.filter((e) => e.category === catFilter);
  const totalMonth = monthItems.reduce((s, e) => s + e.amount, 0);

  const byCategory = CATEGORIES.map((cat) => {
    const items = monthItems.filter((e) => e.category === cat);
    return { cat, count: items.length, amount: items.reduce((s, e) => s + e.amount, 0) };
  }).filter((x) => x.amount > 0);

  async function addExpense(e: React.FormEvent) {
    e.preventDefault();
    const amount = parseVndInput(amountText);
    if (amount <= 0) return notify("Vui lòng nhập số tiền lớn hơn 0.", "error");
    setBusy(true);
    try {
      await api("/api/admin/expenses", {
        method: "POST",
        token,
        body: JSON.stringify({ category, amount, description, date }),
      });
      notify("Đã thêm khoản chi phí.");
      setAmountText("");
      setDescription("");
      setOpen(false);
      setMonth(date.slice(0, 7));
      await reload();
    } catch (err) {
      notify((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Xóa khoản chi phí này?")) return;
    try {
      await api(`/api/admin/expenses/${id}`, { method: "DELETE", token });
      notify("Đã xóa khoản chi.");
      await reload();
    } catch (err) {
      notify((err as Error).message, "error");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 border border-paper-3 bg-white p-1">
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
            className="grid size-8 place-items-center hover:text-son"
            aria-label="Tháng trước"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="min-w-32 text-center text-sm font-semibold">{monthLabel(month)}</span>
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonth(m, 1))}
            className="grid size-8 place-items-center hover:text-son"
            aria-label="Tháng sau"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        <button onClick={() => setOpen(true)} className="btn btn-primary py-2 text-xs">
          <Plus className="size-4" /> Thêm chi phí
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="border border-paper-3 bg-white p-5">
          <p className="text-xs font-semibold tracking-wider text-ink-soft uppercase">Tổng chi phí {monthLabel(month)}</p>
          <p className="mt-2 font-serif text-3xl text-son">{vnd(totalMonth)}</p>
          <p className="mt-1 text-xs text-ink-soft">{monthItems.length} khoản chi</p>
        </div>

        <div className="border border-paper-3 bg-white p-5 sm:col-span-1 lg:col-span-2">
          <p className="text-xs font-semibold tracking-wider text-ink-soft uppercase">Phân bổ theo danh mục</p>
          {byCategory.length ? (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {byCategory.map((row) => (
                <div key={row.cat} className="flex items-center justify-between border-b border-paper-3/60 pb-1.5 text-sm">
                  <span>{EXPENSE_CATEGORY_LABELS[row.cat]} <span className="text-xs text-ink-soft">({row.count})</span></span>
                  <span className="font-semibold">{vnd(row.amount)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-sm text-ink-soft">Chưa có khoản chi nào trong {monthLabel(month).toLowerCase()}.</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCatFilter("ALL")}
          className={`rounded-full border px-3.5 py-1 text-xs font-semibold ${
            catFilter === "ALL" ? "border-son bg-son text-paper" : "border-paper-3 bg-white hover:border-son/50"
          }`}
        >
          Tất cả ({monthItems.length})
        </button>
        {CATEGORIES.map((cat) => {
          const cnt = monthItems.filter((e) => e.category === cat).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`rounded-full border px-3.5 py-1 text-xs font-semibold ${
                catFilter === cat ? "border-son bg-son text-paper" : "border-paper-3 bg-white hover:border-son/50"
              }`}
            >
              {EXPENSE_CATEGORY_LABELS[cat]} {cnt > 0 ? `(${cnt})` : ""}
            </button>
          );
        })}
      </div>

      {!filtered.length ? (
        <p className="border border-dashed border-paper-3 bg-white p-10 text-center text-ink-soft">
          Chưa có khoản chi phí nào phù hợp. Bấm “+ Thêm chi phí” để ghi nhận tiền đi chợ, công phục vụ, phụ bếp…
        </p>
      ) : (
        <div className="overflow-x-auto border border-paper-3 bg-white">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-paper-2 text-left text-xs tracking-wider text-ink-soft uppercase">
              <tr>
                <th className="p-3">Ngày</th>
                <th className="p-3">Danh mục</th>
                <th className="p-3">Mô tả</th>
                <th className="p-3 text-right">Số tiền</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-paper-3">
              {filtered.map((e) => (
                <tr key={e.id}>
                  <td className="p-3 whitespace-nowrap">{fullDate(e.date)}</td>
                  <td className="p-3 font-medium">{EXPENSE_CATEGORY_LABELS[e.category]}</td>
                  <td className="p-3 text-ink-soft">{e.description || "—"}</td>
                  <td className="p-3 text-right font-semibold text-son">{vnd(e.amount)}</td>
                  <td className="p-3 text-right">
                    <button onClick={() => remove(e.id)} className="p-1.5 text-ink-soft hover:text-son" aria-label="Xóa">
                      <Trash2 className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4" onClick={() => setOpen(false)}>
          <div
            className="rise w-full max-w-md border border-paper-3 bg-paper p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-paper-3 pb-3">
              <h2 className="font-serif text-2xl">Thêm khoản chi phí</h2>
              <button type="button" onClick={() => setOpen(false)} className="p-1 text-ink-soft hover:text-son">
                <X className="size-5" />
              </button>
            </div>
            <form onSubmit={addExpense} className="space-y-4">
              <label className="block">
                <span className="label">Danh mục *</span>
                <select className="input" value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{EXPENSE_CATEGORY_LABELS[c]}</option>
                  ))}
                </select>
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label>
                  <span className="label">Số tiền (VNĐ) *</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="input"
                    value={amountText}
                    onChange={(e) => setAmountText(formatVndInput(e.target.value))}
                    placeholder="VD: 350.000"
                    required
                  />
                </label>
                <label>
                  <span className="label">Ngày chi *</span>
                  <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} required />
                </label>
              </div>
              <label className="block">
                <span className="label">Ghi chú / chi tiết</span>
                <textarea
                  className="input min-h-20"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="VD: Đi chợ nấu Set 2 cho 8 khách, công phụ bếp ca tối…"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpen(false)} className="btn btn-outline py-2 text-xs">Hủy</button>
                <button type="submit" disabled={busy} className="btn btn-primary py-2 text-xs">
                  {busy && <Loader2 className="size-4 animate-spin" />} Lưu chi phí
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
