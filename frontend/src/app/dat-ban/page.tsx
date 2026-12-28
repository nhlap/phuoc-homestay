import { PageShell, PageTitle } from "@/components/page-shell";
import { TableBookingForm } from "@/components/table-booking-form";
import { getMenus } from "@/lib/api";

export const dynamic = "force-dynamic";
export const metadata = { title: "Đặt bàn" };

export default async function BookTablePage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { date } = await searchParams;
  const { today, setMenus } = await getMenus(1);
  return (
    <PageShell>
      <PageTitle eyebrow="Đặt bàn" title="Đặt bàn dùng set menu trong ngày">
        Ngày lẻ phục vụ Set menu 1, ngày chẵn phục vụ Set menu 2. Khách lưu trú và khách ghé ăn đều có thể đặt trước.
      </PageTitle>
      <div className="mx-auto max-w-6xl px-5 py-12">
        <TableBookingForm today={today} setMenus={setMenus} initialDate={date} />
      </div>
    </PageShell>
  );
}
