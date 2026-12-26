"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { SeaBand } from "./SeaBand";
import { Footer } from "./Footer";
import { GoogleOneTap } from "@/components/auth/GoogleOneTap";
import { LocationGate } from "@/components/city/LocationGate";
import { ProfileCompletionBanner } from "@/components/account/ProfileCompletionBanner";
import { CampaignSlot } from "@/components/campaigns/CampaignSlot";
import { CampaignSpotlight } from "@/components/campaigns/CampaignSpotlight";
import { splitMarket } from "@/lib/markets";
import { useCountry } from "@/context/CountryContext";
import { cn } from "@/lib/utils";

export function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { country } = useCountry();
  // مسارات /auth و /admin لها هيكلها الخاص — لا نغلّفها بشريط التنقّل العام والتذييل
  const isBare = pathname.startsWith("/auth") || pathname.startsWith("/admin");
  // ⚠️ **الصفحة الأولى تُدير إطارها بنفسها**: تأليفها مِلء الشاشة بترويسة
  // زجاجية فوق الصورة، فإقحام الشريط العام والتذييل والشريط السفلي فوقها
  // يُنتج ترويستين وشريط تنقّل يقطع المشهد. وهي أيضاً **قبل** اختيار السوق،
  // فلا معنى لبوّابة الموقع فيها.
  const isLanding = pathname === "/";

  if (isLanding) return <>{children}</>;
  // محادثة مفتوحة = شاشة كاملة بلا شريط سفلي (مطابق للتطبيق)
  // ومساعد مسكني شاشة محادثة أيضاً: نافذته تملأ الشاشة ومؤلِّفه في أسفلها، فلا
  // تذييل يدفعه تحت الطيّة ولا شريط سفليّ يغطّيه.
  const isAssistant = pathname === "/assistant";
  const isChatConversation =
    (pathname.startsWith("/chat/") && pathname !== "/chat") || isAssistant;

  if (isBare) return <>{children}</>;

  // `/ye` يُصيَّر على الخادم من `/market/ye` (إعادة كتابة) — والنمط يقبل الاثنين.
  // الرئيسية وبوّابة الموقع تفرشان خريطتهما خلف الترويسة، فلا بحر عامّ فوقها.
  const isMarketHome = /^\/(market\/)?[a-z]{2}$/i.test(pathname);
  const isLocation = pathname === "/location";
  const ownBackdrop = isMarketHome || isLocation;

  return (
    <div className="relative flex min-h-screen flex-col">
      {/* نافذة Google One Tap تلقائياً للزوّار غير المسجّلين */}
      <GoogleOneTap />
      {/* بلا مدينة على شاشة تعتمد على السوق → تحويل إلى `/location` ثم عودة:
          من يصل من جوجل إلى /properties يعود إليها لا إلى الرئيسية. */}
      <LocationGate />
      {!ownBackdrop && <SeaBand />}
      {!isLocation && <Navbar floating={isMarketHome} />}
      {/* ترغيب لطيف (لا إجبار) لإكمال الهاتف/المدينة للمستخدم المسجّل غير المكتمل */}
      <ProfileCompletionBanner />
      <main className="relative flex flex-1 flex-col">{children}</main>
      {/* إعلان «كل الصفحات» — فوق التذييل، لا في المحادثة ولا في بوّابة الموقع. */}
      {!isChatConversation && !isLocation && (
        <CampaignSlot placement="site_wide" siteWide country={splitMarket(pathname).market ?? country?.code} shell />
      )}
      {/* النافذة المنبثقة — لا فوق محادثة ولا فوق بوّابة الموقع */}
      {!isChatConversation && !isLocation && (
        <CampaignSpotlight pathname={pathname} country={splitMarket(pathname).market ?? country?.code} />
      )}
      {!isChatConversation && !isLocation && <Footer />}
    </div>
  );
}
