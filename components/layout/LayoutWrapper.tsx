"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { usePageBackdrop } from "./PageMarket";
import { SeaBand } from "./SeaBand";
import { Footer } from "./Footer";
import { GoogleOneTap } from "@/components/auth/GoogleOneTap";
import { LocationGate } from "@/components/city/LocationGate";
import { ProfileNudge } from "@/components/account/ProfileNudge";
import { CampaignFloat } from "@/components/campaigns/CampaignFloat";
import { CampaignSpotlight } from "@/components/campaigns/CampaignSpotlight";
import { splitMarket } from "@/lib/markets";
import { useCountry } from "@/context/CountryContext";
import { cn } from "@/lib/utils";

export function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { country } = useCountry();
  const mapBehind = usePageBackdrop();
  // لوحة الإدارة وتسجيل الدخول وبوّابة الأسواق (قبل اختيار السوق) لها هيكلها الخاصّ.
  if (pathname === "/" || pathname === "/login" || pathname.startsWith("/admin")) return <>{children}</>;

  // لا إعلان فوق محادثة ولا فوق المساعد.
  const isChatConversation = pathname.startsWith("/chat") || pathname === "/assistant";

  // `/ye` يُصيَّر على الخادم من `/market/ye` (إعادة كتابة) — والنمط يقبل الاثنين.
  // الرئيسية وبوّابة الموقع تفرشان خريطتهما خلف الترويسة، فلا بحر عامّ فوقها.
  const isMarketHome = /^\/(market\/)?[a-z]{2}$/i.test(pathname);
  const isLocation = pathname === "/location";
  const isForm = /\/(create|edit)$/.test(pathname);
  const ownBackdrop = isMarketHome || isLocation || mapBehind;

  return (
    <div className="relative flex min-h-screen flex-col">
      {/* نافذة Google One Tap تلقائياً للزوّار غير المسجّلين */}
      <GoogleOneTap />
      {/* بلا مدينة على شاشة تعتمد على السوق → تحويل إلى `/location` ثم عودة:
          من يصل من جوجل إلى /properties يعود إليها لا إلى الرئيسية. */}
      <LocationGate />
      {!ownBackdrop && <SeaBand />}
      {!isLocation && <Navbar floating={isMarketHome || mapBehind} />}
      <main className="relative flex flex-1 flex-col">{children}</main>
      {/* النافذة المنبثقة — لا فوق محادثة ولا فوق بوّابة الموقع */}
      {!isChatConversation && !isLocation && (
        <CampaignSpotlight pathname={pathname} country={splitMarket(pathname).market ?? country?.code} />
      )}
      {!isLocation && <Footer />}
      {/* العائمان أسفل الشاشة: متجاوران حين تتّسع، والإعلان فوق التذكير حين تضيق.
          ولا إعلان أمام من يملأ نموذجاً. */}
      {!isChatConversation && !isLocation && (
        <div className="pointer-events-none fixed inset-x-3 bottom-3 z-40 flex flex-col-reverse gap-3 md:inset-x-6 md:bottom-6 xl:flex-row xl:items-end">
          <ProfileNudge />
          {!isForm && <CampaignFloat country={splitMarket(pathname).market ?? country?.code} />}
        </div>
      )}
    </div>
  );
}
