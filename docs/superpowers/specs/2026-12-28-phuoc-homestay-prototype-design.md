# Phước Homestay — bản thử localhost (thiết kế ngắn)

## Mục đích
Website cho Phước Homestay: khách tự **đặt phòng** và **đặt bàn ăn** (mỗi ngày một set menu), chủ nhà quản lý mọi thứ ở `/admin`. Bản này chạy localhost để duyệt giao diện và luồng, sau đó chuyển sang repo chính thức có CI/CD.

## Mục tiêu
- Landing page: hero, 2 phòng (Đông Phòng, Tây Phòng), Menu hôm nay (xem theo ngày), câu chuyện, thư viện ảnh, liên hệ.
- Đặt phòng: chọn ngày, số khách, phòng còn trống → đơn *chờ xác nhận*.
- Đặt bàn: mở cho cả khách ngoài; chọn ngày có menu, giờ, số người → đơn *chờ xác nhận*.
- Admin (mật khẩu): đơn phòng, đơn bàn (xác nhận/hủy), lịch menu theo ngày (ảnh + tên + giá/người), phòng (thông tin, giá, ảnh), **mọi hình ảnh và nội dung trên trang** (logo, hero, giới thiệu, ẩm thực, thư viện).
- Màu theo logo: đỏ son `#C01F2F` trên nền giấy dó; khung viền đôi gợi con dấu triện.

## Không làm trong bản thử
Thanh toán online, gửi Zalo/email, đa ngôn ngữ, nhiều tài khoản admin.

## Cách làm (các hướng đã cân nhắc)
1. **Chọn:** cùng cấu trúc repo Dạ Homestay — `frontend/` Next.js + `backend/` Express, chạy chung `npm run dev`. Dữ liệu tạm lưu file JSON (`backend/data/db.json`), ảnh upload vào `backend/uploads/`. Không cần cài Postgres để chạy thử; khi lên repo chính chỉ thay lớp lưu trữ bằng Prisma + Postgres, API giữ nguyên.
2. Next.js full-stack một khối: nhanh hơn nhưng lệch với kế hoạch tách backend/frontend.
3. Dựng luôn Prisma + Postgres: sát production nhưng thêm bước cài DB chỉ để xem thử.

## Quyết định của người dựng (có thể sửa)
- Khách ngoài được đặt bàn; ngày chưa có menu thì không nhận đặt bàn.
- Giờ đặt bàn và sức chứa mỗi khung giờ chỉnh trong admin (mặc định 11:00–13:00, 17:30–20:00, 20 khách/khung).
- Ảnh mẫu là ảnh tạo bằng AI, thay trong admin.
- Mật khẩu admin mặc định `phuoc2026` (đổi qua `backend/.env`).
