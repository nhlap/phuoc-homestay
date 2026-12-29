import crypto from "node:crypto";
import path from "node:path";
import { NextResponse } from "next/server";
import type { BookingStatus, ExpenseCategory } from "@/lib/api";
import {
  addDays,
  bookingCode,
  checkPassword,
  isIsoDate,
  isRoomAvailable,
  issueToken,
  loadDb,
  nightsBetween,
  resolveMenuForDate,
  saveDb,
  saveMediaDb,
  seatsLeft,
  todayVN,
  verifyToken,
} from "@/lib/server-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PHONE_RE = /^[0-9+\s.]{8,15}$/;
const TIME_RE = /^\d{2}:\d{2}$/;
const EXPENSE_CATS = new Set<ExpenseCategory>([
  "MARKET",
  "SERVICE_STAFF",
  "KITCHEN_HELPER",
  "LAUNDRY",
  "CLEANING",
  "ELECTRICITY_WATER",
  "REPAIR",
  "OTHER",
]);

const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
const err = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

function isAdmin(req: Request): boolean {
  const h = req.headers.get("authorization") ?? "";
  return h.startsWith("Bearer ") && verifyToken(h.slice(7));
}

async function handle(req: Request, segments: string[]): Promise<NextResponse> {
  const method = req.method.toUpperCase();
  const route = segments.join("/");
  const url = new URL(req.url);

  // ---------- Public ----------
  if (method === "GET" && route === "health") {
    return json({ ok: true, storage: "vercel-postgres", today: todayVN() });
  }

  if (method === "GET" && route === "site") {
    const data = await loadDb();
    return json({
      today: todayVN(),
      settings: data.settings,
      rooms: data.rooms.filter((r) => r.active),
      setMenus: data.setMenus,
      experiences: data.experiences.filter((e) => e.active),
    });
  }

  if (method === "GET" && route === "rooms/availability") {
    const checkIn = url.searchParams.get("checkIn") ?? "";
    const checkOut = url.searchParams.get("checkOut") ?? "";
    if (!isIsoDate(checkIn) || !isIsoDate(checkOut)) return err("Ngày không hợp lệ.");
    if (checkOut <= checkIn) return err("Ngày trả phòng phải sau ngày nhận phòng.");
    const data = await loadDb();
    return json({
      nights: nightsBetween(checkIn, checkOut),
      rooms: data.rooms.filter((r) => r.active).map((r) => ({ id: r.id, available: isRoomAvailable(data, r.id, checkIn, checkOut) })),
    });
  }

  if (method === "GET" && route === "menus") {
    const today = todayVN();
    const from = url.searchParams.get("from") || today;
    const days = Math.min(60, Math.max(1, Number(url.searchParams.get("days") || 14)));
    if (!isIsoDate(from)) return err("Ngày không hợp lệ.");
    const data = await loadDb();
    const menus = Array.from({ length: days }, (_, i) => resolveMenuForDate(data, addDays(from, i)));
    return json({ today, setMenus: data.setMenus, menus });
  }

  if (method === "GET" && route === "dining/slots") {
    const date = url.searchParams.get("date") ?? "";
    if (!isIsoDate(date)) return err("Ngày không hợp lệ.");
    const data = await loadDb();
    const menu = resolveMenuForDate(data, date);
    return json({
      menu,
      slots: data.settings.diningTimes.map((time) => ({ time, seatsLeft: seatsLeft(data, date, time) })),
    });
  }

  if (method === "POST" && route === "bookings/room") {
    const b = (await req.json()) as Record<string, unknown>;
    const roomId = String(b.roomId ?? "");
    const checkIn = String(b.checkIn ?? "");
    const checkOut = String(b.checkOut ?? "");
    const guests = Number(b.guests ?? 0);
    const name = String(b.name ?? "").trim();
    const phone = String(b.phone ?? "").trim();
    const email = String(b.email ?? "").trim();
    const note = String(b.note ?? "");
    if (!isIsoDate(checkIn) || !isIsoDate(checkOut)) return err("Ngày không hợp lệ.");
    if (checkIn < todayVN()) return err("Ngày nhận phòng đã qua.");
    if (checkOut <= checkIn) return err("Ngày trả phòng phải sau ngày nhận phòng.");
    if (name.length < 2) return err("Vui lòng nhập họ tên.");
    if (!PHONE_RE.test(phone)) return err("Số điện thoại không hợp lệ.");
    const data = await loadDb();
    const room = data.rooms.find((r) => r.id === roomId && r.active);
    if (!room) return err("Không tìm thấy phòng.", 404);
    if (guests < 1 || guests > room.capacity) return err(`${room.name} tối đa ${room.capacity} khách.`);
    if (!isRoomAvailable(data, room.id, checkIn, checkOut)) return err(`${room.name} đã có khách trong khoảng ngày này.`, 409);
    const nights = nightsBetween(checkIn, checkOut);
    const booking = {
      id: crypto.randomUUID(),
      code: bookingCode("P"),
      roomId: room.id,
      checkIn,
      checkOut,
      nights,
      guests,
      name,
      phone,
      email,
      note,
      deposit: "",
      extraFee: 0,
      extraNote: "",
      completedAt: "",
      total: nights * room.price,
      status: "pending" as BookingStatus,
      createdAt: new Date().toISOString(),
    };
    data.roomBookings.push(booking);
    await saveDb(data);
    return json({ booking, room: { name: room.name } }, 201);
  }

  if (method === "POST" && route === "bookings/table") {
    const b = (await req.json()) as Record<string, unknown>;
    const date = String(b.date ?? "");
    const time = String(b.time ?? "");
    const guests = Number(b.guests ?? 0);
    const name = String(b.name ?? "").trim();
    const phone = String(b.phone ?? "").trim();
    const note = String(b.note ?? "");
    if (!isIsoDate(date)) return err("Ngày không hợp lệ.");
    if (date < todayVN()) return err("Ngày đặt bàn đã qua.");
    if (!TIME_RE.test(time)) return err("Khung giờ không hợp lệ.");
    if (guests < 1 || guests > 50) return err("Số khách không hợp lệ.");
    if (name.length < 2) return err("Vui lòng nhập họ tên.");
    if (!PHONE_RE.test(phone)) return err("Số điện thoại không hợp lệ.");
    const data = await loadDb();
    if (!data.settings.diningTimes.includes(time)) return err("Khung giờ không hợp lệ.");
    const left = seatsLeft(data, date, time);
    if (guests > left) return err(left ? `Khung giờ này chỉ còn ${left} chỗ.` : "Khung giờ này đã kín chỗ.", 409);
    const menu = resolveMenuForDate(data, date);
    const booking = {
      id: crypto.randomUUID(),
      code: bookingCode("B"),
      date,
      time,
      guests,
      name,
      phone,
      note,
      deposit: "",
      extraFee: 0,
      extraNote: "",
      completedAt: "",
      menuTitle: menu.title,
      pricePerGuest: menu.price,
      total: menu.price * guests,
      status: "pending" as BookingStatus,
      createdAt: new Date().toISOString(),
    };
    data.tableBookings.push(booking);
    await saveDb(data);
    return json({ booking }, 201);
  }

  // ---------- Admin Login ----------
  if (method === "POST" && route === "admin/login") {
    const b = (await req.json()) as { password?: string };
    if (!checkPassword(String(b.password ?? ""))) return err("Mật khẩu không đúng.", 401);
    return json({ token: issueToken() });
  }

  // ---------- Admin Protected ----------
  if (segments[0] !== "admin") return err("Không tìm thấy.", 404);
  if (!isAdmin(req)) return err("Phiên đăng nhập hết hạn, vui lòng đăng nhập lại.", 401);

  if (method === "GET" && route === "admin/overview") {
    const data = await loadDb();
    return json({
      today: todayVN(),
      roomBookings: data.roomBookings,
      tableBookings: data.tableBookings,
      setMenus: data.setMenus,
      menus: [...data.menus].sort((a, b) => a.date.localeCompare(b.date)),
      experiences: data.experiences,
      expenses: [...data.expenses].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
      rooms: data.rooms,
      settings: data.settings,
    });
  }

  if (method === "POST" && route === "admin/bookings/room") {
    const b = (await req.json()) as Record<string, unknown>;
    const roomId = String(b.roomId ?? "");
    const checkIn = String(b.checkIn ?? "");
    const checkOut = String(b.checkOut ?? "");
    const guests = Number(b.guests ?? 1);
    const name = String(b.name ?? "").trim();
    const phone = String(b.phone ?? "").trim();
    if (!isIsoDate(checkIn) || !isIsoDate(checkOut) || checkOut <= checkIn) return err("Ngày lưu trú không hợp lệ.");
    if (!name) return err("Vui lòng nhập tên khách.");
    if (!PHONE_RE.test(phone)) return err("Số điện thoại không hợp lệ.");
    const data = await loadDb();
    const room = data.rooms.find((r) => r.id === roomId);
    if (!room) return err("Không tìm thấy phòng.", 404);
    if (!isRoomAvailable(data, room.id, checkIn, checkOut)) return err(`${room.name} đã có đơn trùng ngày này.`, 409);
    const nights = nightsBetween(checkIn, checkOut);
    const booking = {
      id: crypto.randomUUID(),
      code: bookingCode("P"),
      roomId: room.id,
      checkIn,
      checkOut,
      nights,
      guests,
      name,
      phone,
      email: String(b.email ?? "").trim(),
      note: String(b.note ?? ""),
      deposit: String(b.deposit ?? "").trim(),
      extraFee: 0,
      extraNote: "",
      completedAt: "",
      total: nights * room.price,
      status: (b.status === "pending" ? "pending" : "confirmed") as BookingStatus,
      createdAt: new Date().toISOString(),
    };
    data.roomBookings.push(booking);
    await saveDb(data);
    return json(booking, 201);
  }

  if (method === "POST" && route === "admin/bookings/table") {
    const b = (await req.json()) as Record<string, unknown>;
    const date = String(b.date ?? "");
    const time = String(b.time ?? "");
    const guests = Number(b.guests ?? 1);
    const name = String(b.name ?? "").trim();
    const phone = String(b.phone ?? "").trim();
    if (!isIsoDate(date) || !TIME_RE.test(time)) return err("Ngày hoặc giờ không hợp lệ.");
    if (!name) return err("Vui lòng nhập tên khách.");
    if (!PHONE_RE.test(phone)) return err("Số điện thoại không hợp lệ.");
    const data = await loadDb();
    const menu = resolveMenuForDate(data, date);
    const menuTitle = String(b.menuTitle || menu.title);
    const pricePerGuest = b.pricePerGuest !== undefined ? Number(b.pricePerGuest) : menu.price;
    const booking = {
      id: crypto.randomUUID(),
      code: bookingCode("B"),
      date,
      time,
      guests,
      name,
      phone,
      note: String(b.note ?? ""),
      deposit: String(b.deposit ?? "").trim(),
      extraFee: 0,
      extraNote: "",
      completedAt: "",
      menuTitle,
      pricePerGuest,
      total: pricePerGuest * guests,
      status: (b.status === "pending" ? "pending" : "confirmed") as BookingStatus,
      createdAt: new Date().toISOString(),
    };
    data.tableBookings.push(booking);
    await saveDb(data);
    return json(booking, 201);
  }

  if (method === "POST" && segments[1] === "bookings" && (segments[2] === "room" || segments[2] === "table") && segments[4] === "complete") {
    const kind = segments[2];
    const id = segments[3];
    const body = (await req.json()) as { extraFee?: number; extraNote?: string };
    const extraFee = Math.max(0, Math.round(Number(body.extraFee ?? 0)));
    const extraNote = String(body.extraNote ?? "").trim();
    const data = await loadDb();
    const list = kind === "room" ? data.roomBookings : data.tableBookings;
    const item = list.find((x) => x.id === id);
    if (!item) return err("Không tìm thấy đơn.", 404);
    item.extraFee = extraFee;
    item.extraNote = extraNote;
    item.status = "completed";
    item.completedAt = new Date().toISOString();
    await saveDb(data);
    return json(item);
  }

  if (method === "PATCH" && segments[1] === "bookings" && (segments[2] === "room" || segments[2] === "table") && segments[3]) {
    const kind = segments[2];
    const id = segments[3];
    const { status: next } = (await req.json()) as { status: BookingStatus };
    const data = await loadDb();
    if (kind === "room") {
      const item = data.roomBookings.find((x) => x.id === id);
      if (!item) return err("Không tìm thấy đơn.", 404);
      if (next !== "cancelled" && !isRoomAvailable(data, item.roomId, item.checkIn, item.checkOut, item.id))
        return err("Phòng đã có đơn khác trùng ngày.", 409);
      item.status = next;
      await saveDb(data);
      return json(item);
    } else {
      const item = data.tableBookings.find((x) => x.id === id);
      if (!item) return err("Không tìm thấy đơn.", 404);
      item.status = next;
      await saveDb(data);
      return json(item);
    }
  }

  if (method === "PUT" && route === "admin/settings") {
    const body = await req.json();
    const data = await loadDb();
    data.settings = { ...body, diningTimes: [...new Set((body.diningTimes as string[]) ?? [])].sort() };
    await saveDb(data);
    return json(data.settings);
  }

  if (method === "PUT" && segments[1] === "rooms" && segments[2]) {
    const body = await req.json();
    const data = await loadDb();
    const room = data.rooms.find((r) => r.id === segments[2]);
    if (!room) return err("Không tìm thấy phòng.", 404);
    Object.assign(room, body);
    await saveDb(data);
    return json(room);
  }

  if (method === "PUT" && segments[1] === "set-menus" && (segments[2] === "even" || segments[2] === "odd")) {
    const body = await req.json();
    const data = await loadDb();
    data.setMenus[segments[2]] = body;
    await saveDb(data);
    return json(data.setMenus[segments[2]]);
  }

  if (method === "POST" && route === "admin/experiences") {
    const body = await req.json();
    const data = await loadDb();
    const item = { id: crypto.randomUUID(), ...body };
    data.experiences.push(item);
    await saveDb(data);
    return json(item, 201);
  }

  if (method === "PUT" && segments[1] === "experiences" && segments[2]) {
    const body = await req.json();
    const data = await loadDb();
    const item = data.experiences.find((e) => e.id === segments[2]);
    if (!item) return err("Không tìm thấy trải nghiệm.", 404);
    Object.assign(item, body);
    await saveDb(data);
    return json(item);
  }

  if (method === "DELETE" && segments[1] === "experiences" && segments[2]) {
    const data = await loadDb();
    data.experiences = data.experiences.filter((e) => e.id !== segments[2]);
    await saveDb(data);
    return json({ ok: true });
  }

  if (method === "POST" && route === "admin/expenses") {
    const b = (await req.json()) as Record<string, unknown>;
    const category = String(b.category ?? "") as ExpenseCategory;
    const amount = Math.round(Number(b.amount ?? 0));
    const date = String(b.date ?? "");
    const description = String(b.description ?? "").trim();
    if (!EXPENSE_CATS.has(category)) return err("Danh mục không hợp lệ.");
    if (amount < 1) return err("Số tiền phải lớn hơn 0.");
    if (!isIsoDate(date)) return err("Ngày không hợp lệ.");
    const data = await loadDb();
    const item = { id: crypto.randomUUID(), category, amount, description, date, createdAt: new Date().toISOString() };
    data.expenses.push(item);
    await saveDb(data);
    return json(item, 201);
  }

  if (method === "DELETE" && segments[1] === "expenses" && segments[2]) {
    const data = await loadDb();
    data.expenses = data.expenses.filter((e) => e.id !== segments[2]);
    await saveDb(data);
    return json({ ok: true });
  }

  if (method === "POST" && route === "admin/upload") {
    const form = await req.formData();
    const files = form.getAll("files").filter((f): f is File => f instanceof File);
    if (!files.length) return err("Chỉ nhận file ảnh (jpg, png, webp).");
    const urls: string[] = [];
    for (const file of files) {
      if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(file.type)) continue;
      const ext = path.extname(file.name).toLowerCase() || ".jpg";
      const filename = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
      const buf = Buffer.from(await file.arrayBuffer());
      await saveMediaDb(filename, file.type || "image/jpeg", buf);
      urls.push(`/media/uploads/${filename}`);
    }
    if (!urls.length) return err("Chỉ nhận file ảnh (jpg, png, webp).");
    return json({ urls }, 201);
  }

  return err("Không tìm thấy.", 404);
}

async function dispatch(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  try {
    const { path: segments } = await ctx.params;
    return await handle(req, segments);
  } catch (e) {
    console.error(e);
    return err("Lỗi máy chủ.", 500);
  }
}

export const GET = dispatch;
export const POST = dispatch;
export const PUT = dispatch;
export const PATCH = dispatch;
export const DELETE = dispatch;
