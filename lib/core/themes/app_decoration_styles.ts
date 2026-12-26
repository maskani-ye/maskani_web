export abstract class AppDecorationStyles {
  // ─── Spacing & sizing ──────────────────────────────────────────────────────
  static readonly padding = '16px';
  static readonly paddingLg = '20px';
  static readonly radius = '14px';
  static readonly radiusLg = '16px';
  static readonly radiusXl = '28px';
  static readonly radiusCard = '24px';
  static readonly radiusPill = '999px';
  static readonly buttonHeight = '52px';
  static readonly fieldHeight = '52px';
  static readonly tapTarget = '44px';
  static readonly gapSm = '8px';
  static readonly gapMd = '12px';
  static readonly gapLg = '20px';
  static readonly pageWidth = '1400px';
  static readonly desktop = '1101px';
  static readonly headerHeight = '88px';
  static readonly titleHeight = '216px';
  static readonly seaHeight = '380px';
  static readonly panelWidth = '412px';
  static readonly heroHeight = '660px';

  // ─── مسافات بأسمائها: h-header و h-sea و w-panel ───────────────────────────
  static readonly spacing = {
    // أنصاف السلّم: الرقم في أربعة بكسلات
    0.75: '3px', 2.75: '11px', 14.5: '58px', 21: '84px', 26: '104px', 16.5: '66px', 18.5: '74px', 41.5: '166px', 36.5: '146px', 4.5: '18px', 12.5: '50px', 5.5: '22px', 6.5: '26px', 7.5: '30px', 8.5: '34px', 9.5: '38px', 11.5: '46px', 15: '60px', 17: '68px', 17.5: '70px', 18: '72px', 19: '76px', 23: '92px', 25: '100px', 27.5: '110px', 32.5: '130px', 34: '136px', 33: '132px', 22: '88px', 30: '120px', 45: '180px', 55: '220px', 75: '300px', 35: '140px', 37.5: '150px', 42.5: '170px', 47.5: '190px', 50: '200px', 52.5: '210px', 57.5: '230px', 62.5: '250px', 65: '260px', 80: '320px', 82.5: '330px', 90: '360px', 95: '380px', 125: '500px', 140: '560px', 155: '620px', 225: '900px', 250: '1000px', 640: '2560px',
    13: AppDecorationStyles.fieldHeight,
    tap: AppDecorationStyles.tapTarget,
    header: AppDecorationStyles.headerHeight,
    sea: AppDecorationStyles.seaHeight,
    panel: AppDecorationStyles.panelWidth,
    hero: AppDecorationStyles.heroHeight,
    // مكان الخريطة فوق لوحة البحث في الشاشات الضيّقة
    'hero-map': '298px',
    'hero-top': '100px',
    // ارتفاع الورقة فوق صدر الرئيسية
    lift: '28px',
  };

  // ─── الأسماء كما تكتبها الشاشات: rounded-xl و rounded-2xl ──────────────────
  static readonly borderRadius = {
    plot: '3px',
    swatch: '5px',
    segment: '8px',
    check: '9px',
    lg: '12px',
    xl: AppDecorationStyles.radius,
    tile: '18px',
    tab: '26px',
    fact: '22px',
    panel: '20px',
    '2xl': AppDecorationStyles.radiusCard,
    '3xl': AppDecorationStyles.radiusXl,
    card: AppDecorationStyles.radiusLg,
    pill: AppDecorationStyles.radiusPill,
    glass: AppDecorationStyles.radiusXl,
  };

  static readonly maxWidth = {
    shell: AppDecorationStyles.pageWidth,
    'shell-wide': '1560px',
    // العنوان يترك للسوق البارز على البحر مكانه
    headline: 'min(700px, calc(100% - 380px))',
    'headline-md': 'min(700px, calc(100% - 330px))',
    search: '440px',
    help: 'min(560px, 100%)',
    bubble: 'min(80%, 480px)',
    // مجموعة صور داخل المحادثة
    pictures: 'min(88%, 420px)',
    tabs: '340px',
    // تذييل: عمود العلامة، ونموذج النجاح
    brand: '420px',
    done: '460px',
    globe: '820px',
  };

  // نقطة التحوّل إلى عمودين وترويسة كاملة: xl = 1100 بكسل
  static readonly screens = { mini: '361px', xs: '400px', sm: '561px', md: '761px', mid: '861px', lg: '1024px', xl: AppDecorationStyles.desktop, wide: '1241px', wrap: '1301px', '2xl': '1440px', '3xl': '1800px' };

  // أعمدة الصفوف الأفقية: تملأ العرض حين تتّسع، وتُسحب حين تضيق
  static readonly gridAutoColumns = {
    tile: 'minmax(104px, 1fr)',
    city: 'calc((100% - 100px) / 6)',
    'city-md': 'calc((100% - 60px) / 4)',
    'city-sm': '46%',
  };

  // معرض الصور: صفّان، وعلى الجوّال صورة كبيرة فوق صفوف أقصر
  // صفحة الدولة: ثمانٍ في الصفّ وثلاث كبيرة فوقها
  static readonly gridTemplateColumns = {
    24: 'repeat(24, minmax(0, 1fr))',
    calc: 'minmax(0, 1fr) 500px',
    chats: '400px minmax(0, 1fr)',
    chat: 'minmax(0, 1fr) 330px',
    'chat-wide': '330px minmax(0, 1fr) 330px',
    ask: '400px minmax(0, 1fr)',
    'ask-wide': '440px minmax(0, 1fr)',
    lead: 'minmax(0, 1fr) 460px',
    read: 'minmax(0, 1fr) 420px',
    plot: 'minmax(0, 1fr) minmax(0, 1.15fr)',
    cards: 'repeat(auto-fill, minmax(15rem, 1fr))',
    'cards-sm': 'repeat(auto-fill, minmax(13rem, 1fr))',
  };

  static readonly gridTemplateRows = {
    gallery: '240px 240px',
    'gallery-one': '490px',
    'gallery-two': '240px',
    'gallery-sm': '240px 120px 120px',
    'gallery-four': '180px 180px',
  };

  static readonly height = {
    photo: '230px',
    'photo-md': '224px',
    city: '190px',
    panorama: '440px',
    cover: 'clamp(260px, 34vw, 500px)',
    'hood-map': 'clamp(260px, 31vw, 440px)',
    map: 'calc(100dvh - 40px)',
    // المحادثات: القائمة والرسائل والخريطة بارتفاع واحد، وعلى الجوّال ضمن الشاشة
    chat: '740px',
    thread: 'min(740px, calc(100dvh - 40px))',
  };

  static readonly maxHeight = {
    hero: AppDecorationStyles.heroHeight,
    menu: 'calc(100dvh - 24px)',
    thread: 'min(740px, calc(100dvh - 40px))',
  };

  static readonly zIndex = { 60: '60' };

  static readonly minHeight = {
    button: AppDecorationStyles.buttonHeight,
    field: AppDecorationStyles.fieldHeight,
    tap: AppDecorationStyles.tapTarget,
    title: AppDecorationStyles.titleHeight,
    hero: AppDecorationStyles.heroHeight,
    call: '420px',
    'call-sm': '460px',
    service: '300px',
    'service-lg': '360px',
    // محوّل المساحات وصفحة الوحدة
    plot: '560px',
    units: '480px',
    // المدوّنة: المقال الأوّل، وصدر التصنيف، ولوحة المقال الجانبية
    lead: '520px',
    'lead-sm': '460px',
    side: '736px',
    // مركز المساعدة، والصفحة غير الموجودة تحت الترويسة
    help: '560px',
    lost: '672px',
  };
}
