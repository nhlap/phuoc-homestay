export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";

export type ExpenseCategory =
  | "MARKET"
  | "SERVICE_STAFF"
  | "KITCHEN_HELPER"
  | "LAUNDRY"
  | "CLEANING"
  | "ELECTRICITY_WATER"
  | "REPAIR"
  | "OTHER";

export interface Expense {
  id: string;
  category: ExpenseCategory;
  amount: number;
  description: string;
  date: string;
  createdAt: string;
}

export interface Settings {
  name: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  aboutTitle: string;
  aboutText: string;
  diningTitle: string;
  diningText: string;
  phone: string;
  zalo: string;
  email: string;
  address: string;
  mapUrl: string;
  checkInTime: string;
  checkOutTime: string;
  diningTimes: string[];
  seatsPerSlot: number;
  images: { logo: string; hero: string; about: string; dining: string };
  gallery: string[];
}

export interface Room {
  id: string;
  slug: string;
  name: string;
  short: string;
  description: string;
  price: number;
  capacity: number;
  bed: string;
  size: string;
  amenities: string[];
  images: string[];
  active: boolean;
}

export interface SetMenu {
  title: string;
  price: number;
  description: string;
  image: string;
}

export interface SetMenus {
  even: SetMenu;
  odd: SetMenu;
}

export interface DailyMenu extends SetMenu {
  date: string;
}

export interface Experience {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  price: string;
  duration: string;
  image: string;
  active: boolean;
}

export interface RoomBooking {
  id: string;
  code: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  name: string;
  phone: string;
  email: string;
  note: string;
  deposit?: string;
  extraFee?: number;
  extraNote?: string;
  completedAt?: string;
  total: number;
  status: BookingStatus;
  createdAt: string;
}

export interface TableBooking {
  id: string;
  code: string;
  date: string;
  time: string;
  guests: number;
  name: string;
  phone: string;
  note: string;
  deposit?: string;
  extraFee?: number;
  extraNote?: string;
  completedAt?: string;
  menuTitle: string;
  pricePerGuest: number;
  total: number;
  status: BookingStatus;
  createdAt: string;
}

const SERVER_API = process.env.API_URL ?? "http://localhost:4000";
const RETRY_STATUSES = new Set([502, 503, 504]);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Gọi API: trên server gọi thẳng backend, trên trình duyệt đi qua rewrite /api của Next. Tự thử lại khi backend đang khởi động (502/503/504). */
export async function api<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const base = typeof window === "undefined" ? SERVER_API : "";
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (init.token) headers.set("Authorization", `Bearer ${init.token}`);

  const method = (init.method ?? "GET").toUpperCase();
  const maxAttempts = method === "GET" ? 4 : 2;

  let lastError: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const res = await fetch(`${base}${path}`, { ...init, headers, cache: "no-store" });
      if (RETRY_STATUSES.has(res.status) && attempt < maxAttempts - 1) {
        await sleep(1500 * (attempt + 1));
        continue;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new ApiError(res.status, (data as { error?: string }).error ?? "Có lỗi xảy ra, vui lòng thử lại.");
      return data as T;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      lastError = err;
      if (attempt < maxAttempts - 1) {
        await sleep(1500 * (attempt + 1));
        continue;
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Không thể kết nối máy chủ, vui lòng thử lại.");
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function getSite() {
  if (typeof window === "undefined" && !process.env.API_URL && process.env.DATABASE_URL) {
    const { loadDb, todayVN } = await import("./server-db");
    const data = await loadDb();
    return {
      today: todayVN(),
      settings: data.settings,
      rooms: data.rooms.filter((r) => r.active),
      setMenus: data.setMenus,
      experiences: data.experiences.filter((e) => e.active),
    };
  }
  return api<{ today: string; settings: Settings; rooms: Room[]; setMenus: SetMenus; experiences: Experience[] }>("/api/site");
}

export async function getMenus(days = 14) {
  if (typeof window === "undefined" && !process.env.API_URL && process.env.DATABASE_URL) {
    const { addDays, loadDb, resolveMenuForDate, todayVN } = await import("./server-db");
    const today = todayVN();
    const data = await loadDb();
    const menus = Array.from({ length: days }, (_, i) => resolveMenuForDate(data, addDays(today, i)));
    return { today, setMenus: data.setMenus, menus };
  }
  return api<{ today: string; setMenus: SetMenus; menus: DailyMenu[] }>(`/api/menus?days=${days}`);
}
