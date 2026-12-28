import "dotenv/config";
import { createApp } from "./app.ts";
import { db } from "./store.ts";

const port = Number(process.env.PORT || 4000);
db(); // nạp hoặc tạo dữ liệu mẫu ngay khi khởi động

createApp().listen(port, () => {
  console.log(`Phước Homestay API: http://localhost:${port}/api/health`);
});
