"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  BedDouble,
  CalendarDays,
  ExternalLink,
  ImageIcon,
  LayoutDashboard,
  Loader2,
  LogOut,
  Receipt,
  Sparkles,
  UtensilsCrossed,
  BookOpen,
} from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { AdminContext, type Overview } from "./context";
import { DashboardTab } from "./dashboard-tab";
import { RoomBookingsTab, TableBookingsTab } from "./bookings-tab";
import { ExpensesTab } from "./expenses-tab";
import { ExperiencesTab } from "./experiences-tab";
import { MenusTab } from "./menus-tab";
import { RevenueTab } from "./revenue-tab";
import { RoomsTab } from "./rooms-tab";
import { SiteTab } from "./site-tab";

const TABS = [
  { id: "dashboard", label: "Tổng quan", icon: LayoutDashboard },
  { id: "table-bookings", label: "Đơn đặt bàn", icon: UtensilsCrossed },
  { id: "room-bookings", label: "Đơn đặt phòng", icon: CalendarDays },
  { id: "revenue", label: "Doanh thu", icon: BarChart3 },
  { id: "expenses", label: "Chi phí", icon: Receipt },
  { id: "menus", label: "Menu theo ngày", icon: BookOpen },
  { id: "experiences", label: "Trải nghiệm", icon: Sparkles },
  { id: "rooms", label: "Phòng", icon: BedDouble },
  { id: "site", label: "Hình ảnh & nội dung", icon: ImageIcon },
] as const;
export type TabId = (typeof TABS)[number]["id"];

const TOKEN_KEY = "phuoc-admin-token";

export function AdminApp() {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<Overview | null>(null);
  const [tab, setTab] = useState<TabId>("dashboard");
  const [toast, setToast] = useState<{ msg: string; kind: "ok" | "error" } | null>(null);

  useEffect(() => {
    setToken(localStorage.getItem(TOKEN_KEY));
    setReady(true);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setData(null);
  }, []);

  const reload = useCallback(async () => {
    if (!token) return;
    try {
      setData(await api<Overview>("/api/admin/overview", { token }));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) logout();
    }
  }, [token, logout]);

  useEffect(() => {
    reload();
  }, [reload]);

  const notify = useCallback((msg: string, kind: "ok" | "error" = "ok") => {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 3000);
  }, []);

  if (!ready) return null;
  if (!token)
    return (
      <Login
        onLogin={(t) => {
          localStorage.setItem(TOKEN_KEY, t);
          setToken(t);
        }}
      />
    );
  if (!data)
    return (
      <div className="grid min-h-screen place-items-center">
        <Loader2 className="animate-spin text-son" />
      </div>
    );

  const pendingRooms = data.roomBookings.filter((b) => b.status === "pending").length;
  const pendingTables = data.tableBookings.filter((b) => b.status === "pending").length;
  const badge: Partial<Record<TabId, number>> = { "room-bookings": pendingRooms, "table-bookings": pendingTables };

  return (
    <AdminContext.Provider value={{ token, data, reload, notify }}>
      <div className="min-h-screen bg-paper md:grid md:grid-cols-[250px_1fr]">
        <aside className="flex flex-col bg-son-900 text-paper md:sticky md:top-0 md:h-screen">
          <div className="flex items-center gap-3 border-b border-paper/10 p-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={data.settings.images.logo} alt="" className="size-10 bg-paper p-0.5" />
            <div>
              <p className="font-serif text-lg leading-tight">{data.settings.name}</p>
              <p className="text-[11px] tracking-widest text-paper/50 uppercase">Quản trị</p>
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto p-3 md:flex-1 md:flex-col md:overflow-visible">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex shrink-0 items-center gap-3 rounded-sm px-3 py-2.5 text-left text-sm transition ${
                  tab === t.id ? "bg-son text-paper" : "text-paper/70 hover:bg-paper/5 hover:text-paper"
                }`}
              >
                <t.icon className="size-4" />
                <span className="flex-1">{t.label}</span>
                {!!badge[t.id] && (
                  <span className="rounded-full bg-gold px-2 text-[11px] font-bold text-son-900">{badge[t.id]}</span>
                )}
              </button>
            ))}
          </nav>
          <div className="hidden space-y-1 border-t border-paper/10 p-3 text-sm md:block">
            <Link href="/" target="_blank" className="flex items-center gap-3 px-3 py-2 text-paper/70 hover:text-paper">
              <ExternalLink className="size-4" /> Xem website
            </Link>
            <button onClick={logout} className="flex w-full items-center gap-3 px-3 py-2 text-paper/70 hover:text-paper">
              <LogOut className="size-4" /> Đăng xuất
            </button>
          </div>
        </aside>

        <main className="min-w-0 p-5 md:p-10">
          <h1 className="mb-8 font-serif text-3xl">{TABS.find((t) => t.id === tab)?.label}</h1>
          {tab === "dashboard" && <DashboardTab goTo={setTab} />}
          {tab === "room-bookings" && <RoomBookingsTab />}
          {tab === "table-bookings" && <TableBookingsTab />}
          {tab === "revenue" && <RevenueTab />}
          {tab === "expenses" && <ExpensesTab />}
          {tab === "menus" && <MenusTab />}
          {tab === "experiences" && <ExperiencesTab />}
          {tab === "rooms" && <RoomsTab />}
          {tab === "site" && <SiteTab />}
        </main>
      </div>

      {toast && (
        <div
          className={`rise fixed right-5 bottom-5 z-50 max-w-sm px-5 py-3 text-sm shadow-lg ${
            toast.kind === "ok" ? "bg-ink text-paper" : "bg-son text-paper"
          }`}
        >
          {toast.msg}
        </div>
      )}
    </AdminContext.Provider>
  );
}

function Login({ onLogin }: { onLogin: (token: string) => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { token } = await api<{ token: string }>("/api/admin/login", { method: "POST", body: JSON.stringify({ password }) });
      onLogin(token);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-paper-2 px-5">
      <div className="fret-bg pointer-events-none absolute inset-0" />
      <form onSubmit={submit} className="seal-frame relative w-full max-w-sm bg-white p-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-mark.png" alt="Phước Homestay" className="mx-auto size-20" />
        <h1 className="mt-5 text-center font-serif text-2xl">Quản trị Phước Homestay</h1>
        <label className="mt-8 block">
          <span className="label">Mật khẩu</span>
          <input type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus required />
        </label>
        {error && <p className="mt-3 text-sm text-son">{error}</p>}
        <button className="btn btn-primary mt-6 w-full" disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" />} Đăng nhập
        </button>
        <Link href="/" className="mt-5 block text-center text-xs text-ink-soft hover:text-son">← Về trang chủ</Link>
      </form>
    </div>
  );
}
