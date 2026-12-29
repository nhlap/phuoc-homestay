import crypto from "node:crypto";
import path from "node:path";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import multer from "multer";
import { z, ZodError } from "zod";
import { checkPassword, issueToken, requireAdmin } from "./auth.ts";
import {
  addDays,
  bookingCode,
  isIsoDate,
  isRoomAvailable,
  nightsBetween,
  resolveMenuForDate,
  seatsLeft,
  todayVN,
} from "./logic.ts";
import { UPLOAD_DIR } from "./seed.ts";
import { db, getMedia, reset, save, saveMedia, storageMode } from "./store.ts";
import type { BookingStatus } from "./types.ts";

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const isoDate = z.string().refine(isIsoDate, "Ngày không hợp lệ");
const phone = z.string().trim().regex(/^[0-9+\s.]{8,15}$/, "Số điện thoại không hợp lệ");
const imageUrl = z.string().max(500);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, /^image\/(jpeg|png|webp|gif|avif)$/.test(file.mimetype)),
});

export function createApp() {
  const app = express();
  const corsOrigin = process.env.CORS_ORIGIN;
  app.use(
    cors({
      origin: !corsOrigin ? ["http://localhost:3000", "http://localhost:3001"] : corsOrigin === "*" ? true : corsOrigin.split(","),
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.get("/media/uploads/:filename", async (req, res, next) => {
    const filename = path.basename(req.params.filename);
    const media = await getMedia(filename);
    if (!media) return next();
    res.setHeader("Content-Type", media.mime);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.send(media.bytes);
  });
  app.use("/media/uploads", express.static(UPLOAD_DIR, { maxAge: "1h" }));

  // ---------- Công khai ----------
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, storage: storageMode(), today: todayVN() });
  });

  app.get("/api/site", (_req, res) => {
    const data = db();
    res.json({
      today: todayVN(),
      settings: data.settings,
      rooms: data.rooms.filter((r) => r.active),
      setMenus: data.setMenus,
      experiences: data.experiences.filter((e) => e.active),
    });
  });

  app.get("/api/rooms/availability", (req, res) => {
    const { checkIn, checkOut } = z.object({ checkIn: isoDate, checkOut: isoDate }).parse(req.query);
    if (checkOut <= checkIn) throw new HttpError(400, "Ngày trả phòng phải sau ngày nhận phòng.");
    const data = db();
    res.json({
      nights: nightsBetween(checkIn, checkOut),
      rooms: data.rooms
        .filter((r) => r.active)
        .map((r) => ({ id: r.id, available: isRoomAvailable(data, r.id, checkIn, checkOut) })),
    });
  });

  app.get("/api/menus", (req, res) => {
    const today = todayVN();
    const q = z.object({ from: isoDate.optional(), days: z.coerce.number().int().min(1).max(60).optional() }).parse(req.query);
    const from = q.from ?? today;
    const count = q.days ?? 14;
    const data = db();
    const menus = Array.from({ length: count }, (_, i) => resolveMenuForDate(data, addDays(from, i)));
    res.json({ today, setMenus: data.setMenus, menus });
  });

  app.get("/api/dining/slots", (req, res) => {
    const { date } = z.object({ date: isoDate }).parse(req.query);
    const data = db();
    const menu = resolveMenuForDate(data, date);
    res.json({
      menu,
      slots: data.settings.diningTimes.map((time) => ({ time, seatsLeft: seatsLeft(data, date, time) })),
    });
  });

  app.post("/api/bookings/room", (req, res) => {
    const body = z
      .object({
        roomId: z.string(),
        checkIn: isoDate,
        checkOut: isoDate,
        guests: z.number().int().min(1).max(10),
        name: z.string().trim().min(2).max(80),
        phone,
        email: z.string().trim().email().or(z.literal("")).default(""),
        note: z.string().max(500).default(""),
      })
      .parse(req.body);
    const data = db();
    const room = data.rooms.find((r) => r.id === body.roomId && r.active);
    if (!room) throw new HttpError(404, "Không tìm thấy phòng.");
    if (body.checkIn < todayVN()) throw new HttpError(400, "Ngày nhận phòng đã qua.");
    if (body.checkOut <= body.checkIn) throw new HttpError(400, "Ngày trả phòng phải sau ngày nhận phòng.");
    if (body.guests > room.capacity) throw new HttpError(400, `${room.name} tối đa ${room.capacity} khách.`);
    if (!isRoomAvailable(data, room.id, body.checkIn, body.checkOut))
      throw new HttpError(409, `${room.name} đã có khách trong khoảng ngày này.`);
    const nights = nightsBetween(body.checkIn, body.checkOut);
    const booking = {
      ...body,
      id: crypto.randomUUID(),
      code: bookingCode("P"),
      deposit: "",
      extraFee: 0,
      extraNote: "",
      completedAt: "",
      nights,
      total: nights * room.price,
      status: "pending" as BookingStatus,
      createdAt: new Date().toISOString(),
    };
    data.roomBookings.push(booking);
    save();
    res.status(201).json({ booking, room: { name: room.name } });
  });

  app.post("/api/bookings/table", (req, res) => {
    const body = z
      .object({
        date: isoDate,
        time: z.string().regex(/^\d{2}:\d{2}$/),
        guests: z.number().int().min(1).max(50),
        name: z.string().trim().min(2).max(80),
        phone,
        note: z.string().max(500).default(""),
      })
      .parse(req.body);
    const data = db();
    if (body.date < todayVN()) throw new HttpError(400, "Ngày đặt bàn đã qua.");
    const menu = resolveMenuForDate(data, body.date);
    if (!data.settings.diningTimes.includes(body.time)) throw new HttpError(400, "Khung giờ không hợp lệ.");
    const left = seatsLeft(data, body.date, body.time);
    if (body.guests > left) throw new HttpError(409, left ? `Khung giờ này chỉ còn ${left} chỗ.` : "Khung giờ này đã kín chỗ.");
    const booking = {
      ...body,
      id: crypto.randomUUID(),
      code: bookingCode("B"),
      deposit: "",
      extraFee: 0,
      extraNote: "",
      completedAt: "",
      menuTitle: menu.title,
      pricePerGuest: menu.price,
      total: menu.price * body.guests,
      status: "pending" as BookingStatus,
      createdAt: new Date().toISOString(),
    };
    data.tableBookings.push(booking);
    save();
    res.status(201).json({ booking });
  });

  // ---------- Admin ----------
  app.post("/api/admin/login", (req, res) => {
    const { password } = z.object({ password: z.string() }).parse(req.body);
    if (!checkPassword(password)) throw new HttpError(401, "Mật khẩu không đúng.");
    res.json({ token: issueToken() });
  });

  const admin = express.Router();
  admin.use(requireAdmin);

  admin.get("/overview", (_req, res) => {
    const data = db();
    const today = todayVN();
    res.json({
      today,
      roomBookings: data.roomBookings,
      tableBookings: data.tableBookings,
      setMenus: data.setMenus,
      menus: [...data.menus].sort((a, b) => a.date.localeCompare(b.date)),
      experiences: data.experiences,
      expenses: [...data.expenses].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
      rooms: data.rooms,
      settings: data.settings,
    });
  });

  const status = z.object({ status: z.enum(["pending", "confirmed", "completed", "cancelled"]) });
  const completeSchema = z.object({
    extraFee: z.number().int().min(0).max(500_000_000).default(0),
    extraNote: z.string().trim().max(300).default(""),
  });

  admin.post("/bookings/room", (req, res) => {
    const body = z
      .object({
        roomId: z.string(),
        checkIn: isoDate,
        checkOut: isoDate,
        guests: z.number().int().min(1).max(10),
        name: z.string().trim().min(1, "Vui lòng nhập tên khách").max(80),
        phone,
        email: z.string().trim().email().or(z.literal("")).default(""),
        note: z.string().max(500).default(""),
        deposit: z.string().trim().max(120).default(""),
        status: z.enum(["pending", "confirmed"]).default("confirmed"),
      })
      .parse(req.body);
    const data = db();
    const room = data.rooms.find((r) => r.id === body.roomId);
    if (!room) throw new HttpError(404, "Không tìm thấy phòng.");
    if (body.checkOut <= body.checkIn) throw new HttpError(400, "Ngày trả phòng phải sau ngày nhận phòng.");
    if (!isRoomAvailable(data, room.id, body.checkIn, body.checkOut))
      throw new HttpError(409, `${room.name} đã có đơn trùng trong khoảng ngày này.`);
    const nights = nightsBetween(body.checkIn, body.checkOut);
    const booking = {
      ...body,
      id: crypto.randomUUID(),
      code: bookingCode("P"),
      extraFee: 0,
      extraNote: "",
      completedAt: "",
      nights,
      total: nights * room.price,
      createdAt: new Date().toISOString(),
    };
    data.roomBookings.push(booking);
    save();
    res.status(201).json(booking);
  });

  admin.post("/bookings/table", (req, res) => {
    const body = z
      .object({
        date: isoDate,
        time: z.string().regex(/^\d{2}:\d{2}$/, "Khung giờ không hợp lệ"),
        guests: z.number().int().min(1).max(100),
        name: z.string().trim().min(1, "Vui lòng nhập tên khách").max(80),
        phone,
        note: z.string().max(500).default(""),
        deposit: z.string().trim().max(120).default(""),
        menuTitle: z.string().trim().max(120).optional(),
        pricePerGuest: z.number().int().min(0).optional(),
        status: z.enum(["pending", "confirmed"]).default("confirmed"),
      })
      .parse(req.body);
    const data = db();
    const menu = resolveMenuForDate(data, body.date);
    const menuTitle = body.menuTitle || menu.title;
    const pricePerGuest = body.pricePerGuest ?? menu.price;
    const booking = {
      id: crypto.randomUUID(),
      code: bookingCode("B"),
      date: body.date,
      time: body.time,
      guests: body.guests,
      name: body.name,
      phone: body.phone,
      note: body.note,
      deposit: body.deposit,
      extraFee: 0,
      extraNote: "",
      completedAt: "",
      menuTitle,
      pricePerGuest,
      total: pricePerGuest * body.guests,
      status: body.status,
      createdAt: new Date().toISOString(),
    };
    data.tableBookings.push(booking);
    save();
    res.status(201).json(booking);
  });

  admin.post("/bookings/room/:id/complete", (req, res) => {
    const { extraFee, extraNote } = completeSchema.parse(req.body);
    const b = db().roomBookings.find((x) => x.id === req.params.id);
    if (!b) throw new HttpError(404, "Không tìm thấy đơn.");
    b.extraFee = extraFee;
    b.extraNote = extraNote;
    b.status = "completed";
    b.completedAt = new Date().toISOString();
    save();
    res.json(b);
  });

  admin.post("/bookings/table/:id/complete", (req, res) => {
    const { extraFee, extraNote } = completeSchema.parse(req.body);
    const b = db().tableBookings.find((x) => x.id === req.params.id);
    if (!b) throw new HttpError(404, "Không tìm thấy đơn.");
    b.extraFee = extraFee;
    b.extraNote = extraNote;
    b.status = "completed";
    b.completedAt = new Date().toISOString();
    save();
    res.json(b);
  });

  admin.patch("/bookings/room/:id", (req, res) => {
    const { status: next } = status.parse(req.body);
    const data = db();
    const b = data.roomBookings.find((x) => x.id === req.params.id);
    if (!b) throw new HttpError(404, "Không tìm thấy đơn.");
    if (next !== "cancelled" && !isRoomAvailable(data, b.roomId, b.checkIn, b.checkOut, b.id))
      throw new HttpError(409, "Phòng đã có đơn khác trùng ngày.");
    b.status = next;
    save();
    res.json(b);
  });

  admin.patch("/bookings/table/:id", (req, res) => {
    const { status: next } = status.parse(req.body);
    const b = db().tableBookings.find((x) => x.id === req.params.id);
    if (!b) throw new HttpError(404, "Không tìm thấy đơn.");
    b.status = next;
    save();
    res.json(b);
  });

  admin.put("/settings", (req, res) => {
    const body = z
      .object({
        name: z.string().min(1),
        tagline: z.string(),
        heroTitle: z.string(),
        heroSubtitle: z.string(),
        aboutTitle: z.string(),
        aboutText: z.string(),
        diningTitle: z.string(),
        diningText: z.string(),
        phone: z.string(),
        zalo: z.string(),
        email: z.string(),
        address: z.string(),
        mapUrl: z.string(),
        checkInTime: z.string(),
        checkOutTime: z.string(),
        diningTimes: z.array(z.string().regex(/^\d{2}:\d{2}$/)).min(1),
        seatsPerSlot: z.number().int().min(1).max(500),
        images: z.object({ logo: imageUrl, hero: imageUrl, about: imageUrl, dining: imageUrl }),
        gallery: z.array(imageUrl).max(40),
      })
      .parse(req.body);
    const data = db();
    data.settings = { ...body, diningTimes: [...new Set(body.diningTimes)].sort() };
    save();
    res.json(data.settings);
  });

  admin.put("/rooms/:id", (req, res) => {
    const body = z
      .object({
        name: z.string().min(1),
        short: z.string(),
        description: z.string(),
        price: z.number().int().min(0),
        capacity: z.number().int().min(1).max(10),
        bed: z.string(),
        size: z.string(),
        amenities: z.array(z.string()),
        images: z.array(imageUrl).max(30),
        active: z.boolean(),
      })
      .parse(req.body);
    const room = db().rooms.find((r) => r.id === req.params.id);
    if (!room) throw new HttpError(404, "Không tìm thấy phòng.");
    Object.assign(room, body);
    save();
    res.json(room);
  });

  admin.put("/set-menus/:parity", (req, res) => {
    const parity = z.enum(["even", "odd"]).parse(req.params.parity);
    const body = z
      .object({ title: z.string().min(1), price: z.number().int().min(0), description: z.string(), image: imageUrl })
      .parse(req.body);
    const data = db();
    data.setMenus[parity] = body;
    save();
    res.json(data.setMenus[parity]);
  });

  admin.put("/menus/:date", (req, res) => {
    const date = isoDate.parse(req.params.date);
    const body = z
      .object({ title: z.string().min(1), price: z.number().int().min(0), description: z.string(), image: imageUrl })
      .parse(req.body);
    const data = db();
    const existing = data.menus.find((m) => m.date === date);
    if (existing) Object.assign(existing, body);
    else data.menus.push({ date, ...body });
    save();
    res.json({ date, ...body });
  });

  admin.delete("/menus/:date", (req, res) => {
    const data = db();
    data.menus = data.menus.filter((m) => m.date !== req.params.date);
    save();
    res.json({ ok: true });
  });

  const experienceSchema = z.object({
    title: z.string().trim().min(1, "Vui lòng nhập tên trải nghiệm").max(100),
    subtitle: z.string().max(160).default(""),
    description: z.string().max(1000).default(""),
    price: z.string().max(80).default(""),
    duration: z.string().max(80).default(""),
    image: imageUrl.default(""),
    active: z.boolean().default(true),
  });

  admin.post("/experiences", (req, res) => {
    const body = experienceSchema.parse(req.body);
    const item = { id: crypto.randomUUID(), ...body };
    db().experiences.push(item);
    save();
    res.status(201).json(item);
  });

  admin.put("/experiences/:id", (req, res) => {
    const body = experienceSchema.parse(req.body);
    const item = db().experiences.find((e) => e.id === req.params.id);
    if (!item) throw new HttpError(404, "Không tìm thấy trải nghiệm.");
    Object.assign(item, body);
    save();
    res.json(item);
  });

  admin.delete("/experiences/:id", (req, res) => {
    const data = db();
    data.experiences = data.experiences.filter((e) => e.id !== req.params.id);
    save();
    res.json({ ok: true });
  });

  const expenseSchema = z.object({
    category: z.enum([
      "MARKET",
      "SERVICE_STAFF",
      "KITCHEN_HELPER",
      "LAUNDRY",
      "CLEANING",
      "ELECTRICITY_WATER",
      "REPAIR",
      "OTHER",
    ]),
    amount: z.number().int().min(1, "Số tiền phải lớn hơn 0").max(1_000_000_000),
    description: z.string().trim().max(300).default(""),
    date: isoDate,
  });

  admin.post("/expenses", (req, res) => {
    const body = expenseSchema.parse(req.body);
    const item = { id: crypto.randomUUID(), ...body, createdAt: new Date().toISOString() };
    db().expenses.push(item);
    save();
    res.status(201).json(item);
  });

  admin.delete("/expenses/:id", (req, res) => {
    const data = db();
    data.expenses = data.expenses.filter((e) => e.id !== req.params.id);
    save();
    res.json({ ok: true });
  });

  admin.post("/upload", upload.array("files", 20), async (req, res) => {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    if (!files.length) throw new HttpError(400, "Chỉ nhận file ảnh (jpg, png, webp), tối đa 10MB.");
    const urls: string[] = [];
    for (const f of files) {
      const ext = path.extname(f.originalname).toLowerCase() || ".jpg";
      const filename = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
      await saveMedia(filename, f.mimetype || "image/jpeg", f.buffer);
      urls.push(`/media/uploads/${filename}`);
    }
    res.status(201).json({ urls });
  });

  admin.post("/reset", async (_req, res) => {
    await reset();
    res.json({ ok: true });
  });

  app.use("/api/admin", admin);

  app.use((_req, res) => {
    res.status(404).json({ error: "Không tìm thấy." });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      res.status(400).json({ error: err.issues[0]?.message ?? "Dữ liệu không hợp lệ." });
      return;
    }
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    if (err instanceof multer.MulterError) {
      res.status(400).json({ error: err.code === "LIMIT_FILE_SIZE" ? "Ảnh vượt quá 10MB." : err.message });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Lỗi máy chủ." });
  });

  return app;
}
