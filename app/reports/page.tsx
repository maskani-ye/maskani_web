import RecentItemsLinks from "@/components/RecentItemsLinks";
import ReportsListClient from "./ReportsListClient";

export default function ReportsPage() {
  return (
    <>
      <ReportsListClient />
      <RecentItemsLinks endpoint="/reports/" hrefPrefix="/reports" heading="أحدث البلاغات" />
    </>
  );
}
