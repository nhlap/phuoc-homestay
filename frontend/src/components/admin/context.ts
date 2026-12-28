"use client";

import { createContext, useContext } from "react";
import { api, type DailyMenu, type Expense, type Experience, type Room, type RoomBooking, type SetMenus, type Settings, type TableBooking } from "@/lib/api";

export interface Overview {
  today: string;
  roomBookings: RoomBooking[];
  tableBookings: TableBooking[];
  setMenus: SetMenus;
  menus: DailyMenu[];
  experiences: Experience[];
  expenses: Expense[];
  rooms: Room[];
  settings: Settings;
}

export interface AdminCtx {
  token: string;
  data: Overview;
  reload: () => Promise<void>;
  notify: (msg: string, kind?: "ok" | "error") => void;
}

export const AdminContext = createContext<AdminCtx | null>(null);

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin outside AdminContext");
  return ctx;
}

export async function uploadImages(token: string, files: FileList | File[]): Promise<string[]> {
  const body = new FormData();
  for (const f of Array.from(files)) body.append("files", f);
  const { urls } = await api<{ urls: string[] }>("/api/admin/upload", { method: "POST", body, token });
  return urls;
}
