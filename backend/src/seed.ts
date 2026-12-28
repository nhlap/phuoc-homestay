import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Database } from "./types.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, "..");
export const DATA_FILE = path.join(ROOT, "data", "db.json");
export const UPLOAD_DIR = path.join(ROOT, "uploads");
const SEED_MEDIA = path.join(ROOT, "seed-media");

const U = (file: string) => `/media/uploads/${file}`;

/** Sao chép ảnh mẫu vào uploads để admin có thể thay như mọi ảnh khác. */
function copySeedMedia(): Set<string> {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const available = new Set<string>();
  if (!fs.existsSync(SEED_MEDIA)) return available;
  for (const file of fs.readdirSync(SEED_MEDIA)) {
    if (!/\.(jpe?g|png|webp)$/i.test(file)) continue;
    fs.copyFileSync(path.join(SEED_MEDIA, file), path.join(UPLOAD_DIR, file));
    available.add(file.replace(/\.(jpe?g|png|webp)$/i, ""));
    available.add(file);
  }
  return available;
}

export function buildSeed(): Database {
  const files = copySeedMedia();
  const pick = (base: string) => {
    for (const ext of ["jpg", "jpeg", "png", "webp"]) if (files.has(`${base}.${ext}`)) return U(`${base}.${ext}`);
    return "";
  };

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
      images: { logo: "/brand/logo-mark.png", hero: pick("hero"), about: pick("about"), dining: pick("dining") },
      gallery: [
        pick("gallery-2"),
        pick("gallery-3"),
        pick("gallery-5"),
        pick("about"),
        pick("dong-phong"),
        pick("tay-phong"),
      ].filter(Boolean),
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
        images: [pick("dong-phong")].filter(Boolean),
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
        images: [pick("tay-phong")].filter(Boolean),
        active: true,
      },
    ],
    setMenus: {
      odd: {
        title: "Set menu 1",
        price: 250000,
        description: [
          "1. Vả trộn tôm thịt",
          "2. Ram Huế",
          "3. Rau dền nước ruốc",
          "4. Thịt heo tôm chua",
          "5. Cá kho tộ",
          "6. Canh mít non tôm thịt",
          "7. Sữa chua nhà làm",
        ].join("\n"),
        image: pick("set-menu-1"),
      },
      even: {
        title: "Set menu 2",
        price: 280000,
        description: [
          "1. Gỏi bưởi mực khô",
          "2. Ram Huế",
          "3. Mực nhồi thịt chiên mắm",
          "4. Thịt heo tôm chua",
          "5. Canh trìa măng chua",
          "6. Salad hải sản",
          "7. Sữa chua nhà làm",
        ].join("\n"),
        image: pick("set-menu-2"),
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
        image: pick("dining"),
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
        image: pick("gallery-2"),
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
        image: pick("about"),
        active: true,
      },
    ],
    expenses: [],
    roomBookings: [],
    tableBookings: [],
  };
}
