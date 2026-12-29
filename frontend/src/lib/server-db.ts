import crypto from "node:crypto";
import { Pool } from "pg";
import type {
  BookingStatus,
  DailyMenu,
  Expense,
  Experience,
  Room,
  RoomBooking,
  SetMenus,
  Settings,
  TableBooking,
} from "./api";

export interface Database {
  settings: Settings;
  rooms: Room[];
  setMenus: SetMenus;
  menus: DailyMenu[];
  experiences: Experience[];
  expenses: Expense[];
  roomBookings: RoomBooking[];
  tableBookings: TableBooking[];
}

const ACTIVE: BookingStatus[] = ["pending", "confirmed", "completed"];
const DAY_MS = 86_400_000;
const TTL_MS = 7 * DAY_MS;

const globalPg = globalThis as unknown as { __phuocPool?: Pool; __phuocSchemaReady?: boolean };

function getPool(): Pool {
  if (!process.env.DATABASE_URL) throw new Error("Missing DATABASE_URL");
  if (!globalPg.__phuocPool) {
    globalPg.__phuocPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 30_000,
    });
  }
  return globalPg.__phuocPool;
}

async function ensureSchema(pool: Pool) {
  if (globalPg.__phuocSchemaReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_state (
      id INT PRIMARY KEY,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS uploaded_media (
      filename TEXT PRIMARY KEY,
      mime TEXT NOT NULL,
      bytes BYTEA NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  globalPg.__phuocSchemaReady = true;
}

function defaultSeed(): Database {
  return {
    settings: {
      name: "Phước Homestay",
      tagline: "Nhà xưa · Phòng ấm · Cơm nhà",
      heroTitle: "Một chốn nghỉ, một mâm cơm nhà",
      heroSubtitle:
        "Hai căn phòng nhỏ – Đông Phòng đón nắng sớm, Tây Phòng ngắm hoàng hôn – và một bàn ăn với thực đơn cơm Huế đổi luân phiên theo ngày.",
      aboutTitle: "Chữ Phước trong con dấu",
      aboutText:
        "Logo của chúng tôi là chữ Phước được khắc như một con dấu triện – lời chúc an lành gửi đến mọi vị khách. Phước Homestay chỉ có hai phòng, để chúng tôi có thể chăm chút từng bữa sáng, từng tách trà và từng mâm cơm tối.",
      diningTitle: "Thực đơn đổi theo ngày",
      diningText:
        "Bếp nhà Phước phục vụ luân phiên 2 set menu cơm Huế: Ngày lẻ phục vụ Set menu 1, Ngày chẵn phục vụ Set menu 2. Khách lưu trú và khách ghé ăn đều có thể đặt bàn trước.",
      phone: "0900 000 000",
      zalo: "0900000000",
      email: "hello@phuochomestay.vn",
      address: "Cập nhật địa chỉ trong trang Admin",
      mapUrl: "https://maps.google.com",
      checkInTime: "14:00",
      checkOutTime: "12:00",
      diningTimes: ["11:00", "11:30", "12:00", "12:30", "17:30", "18:00", "18:30", "19:00", "19:30", "20:00"],
      seatsPerSlot: 20,
      images: {
        logo: "/brand/logo-mark.png",
        hero: "/media/uploads/hero.jpg",
        about: "/media/uploads/about.jpg",
        dining: "/media/uploads/dining.jpg",
      },
      gallery: [
        "/media/uploads/gallery-2.jpg",
        "/media/uploads/gallery-3.jpg",
        "/media/uploads/gallery-5.jpg",
        "/media/uploads/about.jpg",
        "/media/uploads/dong-phong.jpg",
        "/media/uploads/tay-phong.jpg",
      ],
    },
    rooms: [
      {
        id: "dong-phong",
        slug: "dong-phong",
        name: "Đông Phòng",
        short: "Phòng hướng Đông, đón nắng sớm qua khung cửa gỗ.",
        description:
          "Đông Phòng mở cửa về hướng mặt trời mọc. Giường gỗ, chăn ga trắng, khung cửa song gỗ và góc trà nhỏ để bắt đầu ngày mới thật chậm.",
        price: 750000,
        capacity: 2,
        bed: "1 giường đôi 1m8",
        size: "25 m²",
        amenities: ["Điều hòa", "Wi-Fi", "Phòng tắm riêng", "Bữa sáng", "Góc trà", "Nước nóng"],
        images: ["/media/uploads/dong-phong.jpg"],
        active: true,
      },
      {
        id: "tay-phong",
        slug: "tay-phong",
        name: "Tây Phòng",
        short: "Phòng hướng Tây, ấm áp khi hoàng hôn buông xuống.",
        description:
          "Tây Phòng đón ánh chiều vàng. Không gian gỗ ấm, bình gốm, chăn đỏ son – nơi nghỉ ngơi sau một ngày dạo phố và một bữa tối no nê.",
        price: 750000,
        capacity: 2,
        bed: "1 giường đôi 1m6",
        size: "22 m²",
        amenities: ["Điều hòa", "Wi-Fi", "Phòng tắm riêng", "Bữa sáng", "Bàn làm việc", "Nước nóng"],
        images: ["/media/uploads/tay-phong.jpg"],
        active: true,
      },
    ],
    setMenus: {
      odd: {
        title: "Set menu 1",
        price: 250000,
        description:
          "1. Vả trộn tôm thịt\n2. Ram Huế\n3. Rau dền nước ruốc\n4. Thịt heo tôm chua\n5. Cá kho tộ\n6. Canh mít non tôm thịt\n7. Sữa chua nhà làm",
        image: "/media/uploads/set-menu-1.jpg",
      },
      even: {
        title: "Set menu 2",
        price: 280000,
        description:
          "1. Gỏi bưởi mực khô\n2. Ram Huế\n3. Mực nhồi thịt chiên mắm\n4. Thịt heo tôm chua\n5. Canh trìa măng chua\n6. Salad hải sản\n7. Sữa chua nhà làm",
        image: "/media/uploads/set-menu-2.jpg",
      },
    },
    menus: [],
    experiences: [
      {
        id: "cooking-class",
        title: "Cooking Class",
        subtitle: "Cùng vào bếp nấu bữa cơm Huế",
        description:
          "Trải nghiệm tự tay chuẩn bị và nấu những món ăn đặc trưng của Huế cùng bếp nhà Phước, sau đó thưởng thức thành quả ngay tại khu vườn.",
        price: "Liên hệ",
        duration: "2 – 3 giờ",
        image: "/media/uploads/dining.jpg",
        active: true,
      },
      {
        id: "dap-xe",
        title: "Đạp xe dạo làng",
        subtitle: "Chậm rãi qua những con đường xanh",
        description:
          "Đạp xe dọc theo những con đường yên bình quanh homestay, hít thở không khí trong lành buổi sớm hoặc đón hoàng hôn chiều muộn.",
        price: "Miễn phí cho khách lưu trú",
        duration: "Tự do",
        image: "/media/uploads/gallery-2.jpg",
        active: true,
      },
      {
        id: "ngam-chan",
        title: "Ngâm chân thảo dược",
        subtitle: "Thư giãn cuối ngày",
        description:
          "Nước ấm nấu cùng gừng, sả và các loại thảo mộc vườn nhà giúp giải mỏi, dễ ngủ sau một ngày dài dạo phố.",
        price: "80.000₫ / lượt",
        duration: "30 phút",
        image: "/media/uploads/about.jpg",
        active: true,
      },
    ],
    expenses: [],
    roomBookings: [],
    tableBookings: [],
  };
}

export async function loadDb(): Promise<Database> {
  const pool = getPool();
  await ensureSchema(pool);
  const res = await pool.query<{ data: Database }>("SELECT data FROM app_state WHERE id = 1");
  if (res.rows[0]?.data) {
    const d = res.rows[0].data;
    if (!d.expenses) d.expenses = [];
    if (!d.experiences) d.experiences = [];
    return d;
  }
  const seed = defaultSeed();
  await pool.query(
    "INSERT INTO app_state (id, data, updated_at) VALUES (1, $1::jsonb, NOW()) ON CONFLICT (id) DO NOTHING",
    [JSON.stringify(seed)],
  );
  return seed;
}

export async function saveDb(data: Database): Promise<void> {
  const pool = getPool();
  await ensureSchema(pool);
  await pool.query(
    "INSERT INTO app_state (id, data, updated_at) VALUES (1, $1::jsonb, NOW()) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()",
    [JSON.stringify(data)],
  );
}

export async function saveMediaDb(filename: string, mime: string, bytes: Buffer): Promise<void> {
  const pool = getPool();
  await ensureSchema(pool);
  await pool.query(
    "INSERT INTO uploaded_media (filename, mime, bytes) VALUES ($1, $2, $3) ON CONFLICT (filename) DO UPDATE SET mime = EXCLUDED.mime, bytes = EXCLUDED.bytes",
    [filename, mime, bytes],
  );
}

export async function getMediaDb(filename: string): Promise<{ mime: string; bytes: Buffer } | null> {
  const pool = getPool();
  await ensureSchema(pool);
  const res = await pool.query<{ mime: string; bytes: Buffer }>(
    "SELECT mime, bytes FROM uploaded_media WHERE filename = $1",
    [filename],
  );
  return res.rows[0] ?? null;
}

export function todayVN(now = new Date()): string {
  return new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export function nightsBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);
}

export function isIsoDate(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

export function isRoomAvailable(db: Database, roomId: string, checkIn: string, checkOut: string, ignoreId?: string): boolean {
  return !db.roomBookings.some(
    (b) => b.roomId === roomId && b.id !== ignoreId && ACTIVE.includes(b.status) && checkIn < b.checkOut && b.checkIn < checkOut,
  );
}

export function seatsLeft(db: Database, date: string, time: string): number {
  const taken = db.tableBookings
    .filter((b) => b.date === date && b.time === time && ACTIVE.includes(b.status))
    .reduce((sum, b) => sum + b.guests, 0);
  return Math.max(0, db.settings.seatsPerSlot - taken);
}

export function resolveMenuForDate(db: Database, date: string): DailyMenu {
  const override = db.menus.find((m) => m.date === date);
  if (override) return override;
  const isEven = Number(date.slice(8, 10)) % 2 === 0;
  return { date, ...(isEven ? db.setMenus.even : db.setMenus.odd) };
}

export function bookingCode(prefix: "P" | "B"): string {
  const d = todayVN().slice(2).replaceAll("-", "");
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}${d}-${rand}`;
}

const secret = () => process.env.ADMIN_SECRET || "dev-secret";
const sign = (p: string) => crypto.createHmac("sha256", secret()).update(p).digest("base64url");

export function checkPassword(input: string): boolean {
  const expected = Buffer.from(process.env.ADMIN_PASSWORD || "phuoc2026");
  const given = Buffer.from(input);
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}

export function issueToken(): string {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + TTL_MS })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifyToken(token: string): boolean {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expected = sign(payload);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  try {
    const { exp } = JSON.parse(Buffer.from(payload, "base64url").toString()) as { exp: number };
    return exp > Date.now();
  } catch {
    return false;
  }
}
