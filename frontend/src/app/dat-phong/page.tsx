import { PageShell, PageTitle } from "@/components/page-shell";
import { RoomBookingForm } from "@/components/room-booking-form";
import { getSite } from "@/lib/api";

export const dynamic = "force-dynamic";
export const metadata = { title: "Đặt phòng" };

export default async function BookRoomPage({ searchParams }: { searchParams: Promise<{ room?: string }> }) {
  const { room } = await searchParams;
  const { rooms, settings } = await getSite();
  return (
    <PageShell>
      <PageTitle eyebrow="Đặt phòng" title="Chọn ngày và căn phòng của bạn">
        Đơn đặt phòng sẽ ở trạng thái chờ xác nhận. Nhà Phước sẽ gọi hoặc nhắn Zalo cho bạn trong thời gian sớm nhất.
      </PageTitle>
      <div className="mx-auto max-w-6xl px-5 py-12">
        <RoomBookingForm rooms={rooms} initialRoom={room} checkInTime={settings.checkInTime} checkOutTime={settings.checkOutTime} />
      </div>
    </PageShell>
  );
}
