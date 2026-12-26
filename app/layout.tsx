import type { Metadata, Viewport } from "next";
import { AppLightColors } from "@/lib/core/themes/app_colors";
import { jsonLdHtml } from "@/lib/jsonLd";
import localFont from "next/font/local";
import "./globals.css";
import { Toaster } from "sonner";

/**
 * **IBM Plex Sans Arabic**: خطّ الواجهة، مستضاف ذاتياً (رخصة OFL).
 * ملفّ للعربية وملفّ للاتينية والأرقام، فلا يُنزَّل إلا ما تحويه الصفحة.
 */
const plex = localFont({
  src: [
    { path: "./fonts/plex-arabic-300.woff2", weight: "300", style: "normal" },
    { path: "./fonts/plex-arabic-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/plex-arabic-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/plex-arabic-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/plex-arabic-700.woff2", weight: "700", style: "normal" },
  ],
  declarations: [{ prop: "unicode-range", value: "U+0600-06FF, U+0750-077F, U+0870-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC, U+102E0-102FB, U+10E60-10E7E, U+10EC2-10EC7, U+10EC9-10EEE, U+10EF0-10EFF, U+1EE00-1EE03, U+1EE05-1EE1F, U+1EE21-1EE22, U+1EE24, U+1EE27, U+1EE29-1EE32, U+1EE34-1EE37, U+1EE39, U+1EE3B, U+1EE42, U+1EE47, U+1EE49, U+1EE4B, U+1EE4D-1EE4F, U+1EE51-1EE52, U+1EE54, U+1EE57, U+1EE59, U+1EE5B, U+1EE5D, U+1EE5F, U+1EE61-1EE62, U+1EE64, U+1EE67-1EE6A, U+1EE6C-1EE72, U+1EE74-1EE77, U+1EE79-1EE7C, U+1EE7E, U+1EE80-1EE89, U+1EE8B-1EE9B, U+1EEA1-1EEA3, U+1EEA5-1EEA9, U+1EEAB-1EEBB, U+1EEF0-1EEF1" }],
  display: "swap",
  variable: "--font-plex",
});

const plexLatin = localFont({
  src: [
    { path: "./fonts/plex-latin-300.woff2", weight: "300", style: "normal" },
    { path: "./fonts/plex-latin-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/plex-latin-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/plex-latin-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/plex-latin-700.woff2", weight: "700", style: "normal" },
  ],
  declarations: [{ prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" }],
  display: "swap",
  variable: "--font-plex-latin",
});

/** Alexandria — خطّ اسم «مسكني» في الشعار وحده (OFL، 12 ك.ب للحروف العربية). */
const alexandria = localFont({
  src: [{ path: "./fonts/Alexandria-Arabic-Bold.woff2", weight: "700", style: "normal" }],
  display: "swap",
  variable: "--font-alexandria",
});
import { AuthProvider } from "@/context/AuthContext";
import { CityProvider } from "@/context/CityContext";
import { CountryProvider } from "@/context/CountryContext";
import { AuthGateProvider } from "@/context/AuthGate";
import { LayoutWrapper } from "@/components/layout/LayoutWrapper";
import { Analytics } from "@/components/Analytics";
import { VisitTracker } from "@/components/VisitTracker";
import { AdSenseScript } from "@/components/ads/AdSenseScript";

export const metadata: Metadata = {
  metadataBase: new URL("https://maskani.homes"),
  title: {
    // العلامة أولاً ثم المنفعة: «مسكني» وحدها تُظهرنا بترتيب 4.6 وننال نقرة
    // واحدة من 61 ظهوراً — لأن العنوان لم يقل للباحث ماذا يجد بالداخل.
    // ⚠️ **كان يقول «عقارات اليمن» وهو عنوان الموقع كلّه.**
    // المنصّة تغطّي ستّة أسواق (٤٬٤٢٦ عقاراً، اليمن أصغرها بـ١٨٠)، وهذا
    // العنوان الافتراضيّ يظهر على كل صفحة بلا عنوان خاصّ — وعلى الجذر الذي
    // هو بوّابة الأسواق الستّة. ادّعاءُ سوقٍ واحد يضيّق الصلة ويناقض المحتوى.
    default: "مسكني | عقارات ستّة أسواق عربية: تواصل مع صاحب العقار مباشرة",
    template: "%s | مسكني",
  },
  description: "شقق وأراضٍ وفلل للبيع والإيجار في السعودية والأردن ومصر والعراق وعُمان واليمن، وأدوات وحاسبات وأدلّة للمشتري والمستأجر، مجّاناً وبلا عمولة.",
  keywords: [
    "عقارات", "عقارات السعودية", "عقارات الأردن", "عقارات مصر",
    "عقارات العراق", "عقارات عُمان", "عقارات اليمن",
    "عقارات الرياض", "عقارات عمّان", "عقارات بغداد", "عقارات صنعاء",
    "بيع", "إيجار", "شقق للإيجار", "شقق للبيع",
    "فلل", "أراضي", "محلات تجارية", "خدمات عقارية", "مقاول", "سبّاك", "كهربائي",
    "طلبات عقارية", "بلاغات احتيال عقاري", "مسكني", "maskani",
  ],
  authors: [{ name: "مسكني" }],
  applicationName: "مسكني",
  // ⚠️ `ar-YE` وحدها كانت تربط الموقع بلغة/منطقة اليمن — والموقع يخدم ستّة
  // أسواق. `ar` العامّة تكفي، وكل سوقٍ له مساره الخاصّ المفهرس.
  // ⚠️ **لا `canonical` في الغلاف الجذر.** كان `canonical: "/"` هنا، فورثته كل
  // صفحةٍ لا تُعرّف قانونيّتها الخاصّة — فأعلنت أنّها **نسخةٌ من الصفحة
  // الرئيسية**. وهو ما أبلغت عنه Search Console: «نسخة طبق الأصل، لم يخترها
  // المستخدم نسخة أساسية». `‎/terms` و`‎/privacy` و`‎/help` كانت تُنكر نفسها
  // وتحيل جوجل إلى الجذر، فلا تُفهرَس أبداً.
  //
  // القانونيّة تُعرَّف **في الصفحة** التي تخصّها. والغلاف يبقي `languages`
  // وحدها لأنّها تصف الموقع كلّه لا صفحةً بعينها.
  alternates: { languages: { ar: "/" } },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  verification: {
    // إثبات ملكية Search Console (طريقة «علامة HTML») — رمز عام يُكشف في الصفحة
    // أصلاً، لذا يُثبَّت افتراضياً ويمكن تجاوزه عبر NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION.
    google:
      process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ??
      "_xfGOzb9mTyeNOwTepXCULBYLUmMu49lyf792BCnT-8",
  },
  openGraph: {
    title: "مسكني | عقارات ستّة أسواق عربية: بيع وإيجار شقق وأراضٍ وخدمات",
    description: "شقق وأراضٍ وفلل في السعودية والأردن ومصر والعراق وعُمان واليمن، وخدمات عقارية موثوقة.",
    siteName: "مسكني",
    locale: "ar_AR",
    type: "website",
    // الصورة تُولَّد من `app/opengraph-image.tsx` — لا تُذكر هنا كي لا تُغلب المولَّدة.
  },
  twitter: {
    card: "summary_large_image",
    title: "مسكني | عقارات ستّة أسواق عربية: بيع وإيجار شقق وأراضٍ وخدمات",
    description: "شقق وأراضٍ وفلل في السعودية والأردن ومصر والعراق وعُمان واليمن، وخدمات عقارية موثوقة.",
  },
};

export const viewport: Viewport = {
  themeColor: AppLightColors.primary,
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" data-scroll-behavior="smooth" className={`${plex.variable} ${plexLatin.variable} ${alexandria.variable}`}>
      <body className="font-arabic antialiased bg-background min-h-screen">
        <Analytics />
        <VisitTracker />
        <AdSenseScript />
        {/* بيانات التطبيق المنظّمة: رابطا التنزيل (المباشر و AppGallery) في
            مكان واحد — يجعل جوجل يعرض مسكني تطبيقاً لا صفحة وحسب. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLdHtml({
              "@context": "https://schema.org",
              "@type": "MobileApplication",
              name: "مسكني",
              operatingSystem: "Android",
              applicationCategory: "LifestyleApplication",
              inLanguage: "ar",
              isAccessibleForFree: true,
              downloadUrl: [
                "https://pub-c0a05c2cecc548aaa3a943b5751cf25f.r2.dev/download/maskani.apk",
                "https://appgallery.huawei.com/app/C118696899",
              ],
              publisher: { "@type": "Organization", name: "مسكني", url: "https://maskani.homes" },
            }),
          }}
        />
        {/* بيانات منظّمة للموقع (Organization + WebSite مع مربّع بحث) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLdHtml([
              {
                "@context": "https://schema.org",
                "@type": "Organization",
                "@id": "https://maskani.homes/#organization",
                name: "مسكني",
                // اسمٌ بديل باللاتينية — يُلتقط استعلام «maskani» كما يُلتقط العربيّ.
                alternateName: ["Maskani", "منصة مسكني", "مسكني العقارية"],
                url: "https://maskani.homes",
                logo: "https://maskani.homes/icon.png",
                image: "https://maskani.homes/og.webp",
                description: "منصة عقارية اجتماعية في ستّة أسواق عربية: بيع، إيجار، خدمات، ومكافحة الاحتيال العقاري",
                // ⚠️ **`sameAs` أقوى إشارةٍ تربط اسم العلامة بكيانها عند جوجل**،
                // وغيابها يجعل «مسكني» كلمةً عامّة تنافس عليها جهاتٌ أكبر.
                // ولا يُدرَج إلّا رابطٌ **يستجيب فعلاً**: صفحة بلاي العامّة تردّ
                // 404 لأنّ التطبيق في اختبارٍ مغلق، وإدراج رابطٍ ميت يُضعف
                // الثقة بالبيانات كلّها بدل أن يقوّيها.
                sameAs: ["https://appgallery.huawei.com/app/C118696899"],
                areaServed: ["YE", "SA", "JO", "EG", "IQ", "OM"],
              },
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                "@id": "https://maskani.homes/#website",
                name: "مسكني",
                alternateName: "Maskani",
                url: "https://maskani.homes",
                inLanguage: "ar",
                // ربطٌ صريح بالمنظّمة بدل تكرار تعريفها — كيانٌ واحد لا اثنان.
                publisher: { "@id": "https://maskani.homes/#organization" },
                potentialAction: {
                  "@type": "SearchAction",
                  target: { "@type": "EntryPoint", urlTemplate: "https://maskani.homes/properties?search={query}" },
                  "query-input": "required name=query",
                },
              },
            ]),
          }}
        />
        <AuthProvider>
          <AuthGateProvider>
            <CountryProvider>
              <CityProvider>
              <LayoutWrapper>{children}</LayoutWrapper>
              </CityProvider>
            </CountryProvider>
          </AuthGateProvider>
          <Toaster
            position="top-center"
            richColors
            dir="rtl"
            toastOptions={{ className: "font-arabic" }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
