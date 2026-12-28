import { reset } from "./store.ts";

const data = reset();
console.log(`Đã nạp lại dữ liệu mẫu: ${data.rooms.length} phòng, ${data.menus.length} menu.`);
