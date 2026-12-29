import "dotenv/config";
import { initStore, reset } from "./store.ts";

await initStore();
const data = await reset();
console.log(`Đã nạp lại dữ liệu mẫu: ${data.rooms.length} phòng, 2 set menu (lẻ/chẵn).`);
process.exit(0);
