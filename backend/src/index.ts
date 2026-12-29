import "dotenv/config";
import { createApp } from "./app.ts";
import { db } from "./store.ts";

const port = Number(process.env.PORT || 4000);
db(); // nạp hoặc tạo dữ liệu mẫu ngay khi khởi động

createApp().listen(port, "0.0.0.0", () => {
  console.log(`Phước Homestay API: http://0.0.0.0:${port}/api/health`);
});
