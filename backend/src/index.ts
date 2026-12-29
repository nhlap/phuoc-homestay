import "dotenv/config";
import { createApp } from "./app.ts";
import { initStore, storageMode } from "./store.ts";

const port = Number(process.env.PORT || 4000);

await initStore();

createApp().listen(port, "0.0.0.0", () => {
  console.log(`Phước Homestay API (${storageMode()}): http://0.0.0.0:${port}/api/health`);
});
