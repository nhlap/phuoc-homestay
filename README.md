# Phước Homestay

Website đặt phòng và đặt bàn ăn (set menu theo ngày) cho Phước Homestay.
Cấu trúc monorepo gồm `frontend/` (Next.js) và `backend/` (Express), tương đồng với repo tham khảo để dễ chuyển sang repo chính thức có CI/CD và PostgreSQL/Prisma sau này.

## Chạy ở localhost

```bash
npm run setup
npm run dev
```

- Website: http://localhost:3001
- Trang quản trị: http://localhost:3001/admin (mật khẩu mặc định: `phuoc2026`, chỉnh trong `backend/.env`)
- API: http://localhost:4000/api/health

## Các lệnh khác

- `npm test` — chạy unit test logic đặt phòng & đặt bàn
- `npm run typecheck` — kiểm tra TypeScript cả backend & frontend
- `npm run build` — build production
- `npm run db:reset` — nạp lại dữ liệu mẫu (2 phòng Đông Phòng, Tây Phòng + 7 ngày set menu mẫu)

## Lưu trữ tạm trong bản thử

Dữ liệu hiện lưu tại `backend/data/db.json`, ảnh tải lên lưu trong `backend/uploads/`. Khi chuyển sang repo chính thức, chỉ cần thay `backend/src/store.ts` bằng Prisma + PostgreSQL, giữ nguyên hợp đồng API.
