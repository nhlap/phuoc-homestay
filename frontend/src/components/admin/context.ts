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

/** Nén nhẹ ảnh lớn (>2MB) trên trình duyệt trước khi upload để tải nhanh và không vượt giới hạn kích thước request. */
async function compressIfLarge(file: File): Promise<File> {
  if (file.size <= 2 * 1024 * 1024 || !file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export async function uploadImages(token: string, files: FileList | File[]): Promise<string[]> {
  const body = new FormData();
  for (const f of Array.from(files)) {
    body.append("files", await compressIfLarge(f));
  }
  const { urls } = await api<{ urls: string[] }>("/api/admin/upload", { method: "POST", body, token });
  return urls;
}
