/// ثوابت العلامة: قيم لا تتبدّل مع الثيم أبدًا.
/// الأسماء نفسها في التطبيق، والقيم هي ألوان الهوية المعتمدة.
export abstract class AppBrand {
  // ── ألوان العلامة الأساسية ──
  static readonly navy = '#0F3D40';
  static readonly navyDeep = '#082A2C';
  static readonly navyBright = '#2C7376';
  static readonly gold = '#F5AE3D';
  static readonly goldDeep = '#D98F1F';

  // ── ألوان الشعار ──
  static readonly logoGoldFill = AppBrand.gold;
  static readonly logoBlue = AppBrand.navy;

  // ── التدرّجات ──
  static readonly nightSkyGradient = `linear-gradient(175deg, ${AppBrand.navyDeep} 0%, ${AppBrand.navy} 62%, ${AppBrand.navyBright} 100%)`;
  static readonly heroGradient = `linear-gradient(160deg, ${AppBrand.navyDeep} 0%, ${AppBrand.navy} 60%, ${AppBrand.navyBright} 100%)`;
  static readonly chatBubbleGradient = `linear-gradient(160deg, ${AppBrand.navy}, ${AppBrand.navyBright})`;
  static readonly goldGradient = `linear-gradient(225deg, ${AppBrand.gold}, ${AppBrand.goldDeep})`;

  // ── نصوص فوق الأسطح الداكنة ──
  static readonly onDark = '#FFFFFF';
  static readonly onDark90 = '#E3EEEC';
  static readonly onDark65 = '#CFE0DD';
  static readonly onDark50 = '#ABCDCB';
  static readonly onDarkTile = 'rgba(255, 255, 255, 0.07)';

  // ── البحر على خرائط الواجهة ──
  static readonly sea = '#ABCDCB';
  static readonly seaLight = '#C3DCDA';
  static readonly seaGradient = `linear-gradient(180deg, ${AppBrand.seaLight}, ${AppBrand.sea})`;
  /// بحر بوّابة الأسواق: أعمق تحت الجزيرة
  static readonly seaDeep = '#9FC7C5';
  static readonly marketsSea = `radial-gradient(1100px 700px at 60% 78%, ${AppBrand.seaDeep}, transparent 72%), ${AppBrand.seaGradient}`;
  static readonly land = '#EDF3F1';
  static readonly landLine = '#CFDEDB';

  // ── ظلّ تحت نصّ أبيض فوق صورة ──
  // هالة تحت نصّ يقف فوق خريطة الليل
  static readonly nightGlow = 'radial-gradient(closest-side, rgba(8, 28, 30, 0.9), rgba(8, 28, 30, 0))';
  static readonly scrim = 'linear-gradient(transparent, rgba(8, 42, 44, 0.82) 45%, rgba(8, 42, 44, 0.94))';

  // ── أشكال الأدوات: الجزء الثاني بعد الذهبي، وأرضية فاتحة دافئة ──
  static readonly tide = '#8CC4C2';
  static readonly sand = '#F1E6CF';
}
