import { AppFontWeight } from './app_fonts';

export interface TextStyle {
  fontSize: string;
  lineHeight: string;
  fontWeight?: string;
  letterSpacing?: string;
}

/// سلّم النصوص الموحّد: المقاييس النقيّة (وزن، مقاس، ارتفاع سطر) بلا ألوان.
/// لا يُكتب مقاس في أي شاشة خارج هذا السلّم.
export abstract class AppTextScale {
  // ── عناوين الويب: تكبر مع عرض الشاشة ──
  static readonly hero: TextStyle = { fontSize: 'clamp(40px, 5.6vw, 72px)', lineHeight: '1.08', fontWeight: AppFontWeight.bold, letterSpacing: '-0.03em' };
  static readonly display: TextStyle = { fontSize: 'clamp(34px, 4.4vw, 52px)', lineHeight: '1.14', fontWeight: AppFontWeight.bold, letterSpacing: '-0.02em' };
  static readonly headline: TextStyle = { fontSize: 'clamp(28px, 3.1vw, 42px)', lineHeight: '1.2', fontWeight: AppFontWeight.bold, letterSpacing: '-0.02em' };
  static readonly person: TextStyle = { fontSize: 'clamp(28px, 3vw, 42px)', lineHeight: '1.14', fontWeight: AppFontWeight.bold, letterSpacing: '-0.02em' };
  static readonly heroPanel: TextStyle = { fontSize: 'clamp(30px, 3vw, 42px)', lineHeight: '1.14', fontWeight: AppFontWeight.bold, letterSpacing: '-0.02em' };
  static readonly call: TextStyle = { fontSize: 'clamp(28px, 2.8vw, 40px)', lineHeight: '1.14', fontWeight: AppFontWeight.bold, letterSpacing: '-0.02em' };
  static readonly h1: TextStyle = { fontSize: 'clamp(28px, 2.8vw, 36px)', lineHeight: '1.2', fontWeight: AppFontWeight.bold, letterSpacing: '-0.015em' };
  static readonly h2: TextStyle = { fontSize: 'clamp(22px, 2vw, 26px)', lineHeight: '1.3', fontWeight: AppFontWeight.bold, letterSpacing: '-0.01em' };

  // ── النصوص المشتركة مع التطبيق ──
  static readonly textXl2: TextStyle = { fontSize: '20px', lineHeight: '1.4', fontWeight: AppFontWeight.bold };
  static readonly textXl: TextStyle = { fontSize: '18px', lineHeight: '1.4', fontWeight: AppFontWeight.bold };
  static readonly textLg: TextStyle = { fontSize: '17px', lineHeight: '1.7' };
  static readonly textBase: TextStyle = { fontSize: '15px', lineHeight: '1.6' };
  static readonly textSm: TextStyle = { fontSize: '13px', lineHeight: '1.6' };
  static readonly textXs: TextStyle = { fontSize: '12px', lineHeight: '1.5' };
  static readonly tiny: TextStyle = { fontSize: '11px', lineHeight: '1.4' };
  static readonly small: TextStyle = { fontSize: '14px', lineHeight: '1.6' };
  static readonly label: TextStyle = { fontSize: '16px', lineHeight: '1.5', fontWeight: AppFontWeight.semiBold };
  static readonly figure: TextStyle = { fontSize: '24px', lineHeight: '1.45', fontWeight: AppFontWeight.semiBold };
  static readonly figureLg: TextStyle = { fontSize: '28px', lineHeight: '1.4', fontWeight: AppFontWeight.semiBold };
  static readonly numeral: TextStyle = { fontSize: '44px', lineHeight: '1', fontWeight: AppFontWeight.bold };
  static readonly numeralLg: TextStyle = { fontSize: '64px', lineHeight: '1.15', fontWeight: AppFontWeight.bold, letterSpacing: '-0.03em' };
  static readonly priceLg: TextStyle = { fontSize: '38px', lineHeight: '1.2', fontWeight: AppFontWeight.bold, letterSpacing: '-0.01em' };
  /// حرف الاسم في الدائرة: خُمسا قطرها
  static readonly initial: TextStyle = { fontSize: '40cqw', lineHeight: '1.5', fontWeight: AppFontWeight.semiBold };
  // ── أرقام الأدوات: نتيجة الحاسبة، والمساحة المكتوبة، والمساحة على الخريطة ──
  static readonly result: TextStyle = { fontSize: 'clamp(40px, 4.4vw, 60px)', lineHeight: '1.3', fontWeight: AppFontWeight.bold, letterSpacing: '-0.02em' };
  static readonly plot: TextStyle = { fontSize: '56px', lineHeight: '1.2', fontWeight: AppFontWeight.bold, letterSpacing: '-0.02em' };
  static readonly measure: TextStyle = { fontSize: 'clamp(38px, 4vw, 56px)', lineHeight: '1.1', fontWeight: AppFontWeight.bold, letterSpacing: '-0.02em' };
  /// رقم يُحكى به: ما جرى في شهر، ونموّ البحث
  static readonly lost: TextStyle = { fontSize: '72px', lineHeight: '1', fontWeight: AppFontWeight.bold, letterSpacing: '-0.03em' };
  static readonly proof: TextStyle = { fontSize: 'clamp(44px, 5vw, 72px)', lineHeight: '1', fontWeight: AppFontWeight.bold, letterSpacing: '-0.03em' };
  static readonly growth: TextStyle = { fontSize: 'clamp(44px, 5vw, 68px)', lineHeight: '1.3', fontWeight: AppFontWeight.bold, letterSpacing: '-0.03em' };
  static readonly dial: TextStyle = { fontSize: '36px', lineHeight: '1.1', fontWeight: AppFontWeight.bold };
  static readonly dialSm: TextStyle = { fontSize: '30px', lineHeight: '1.6', fontWeight: AppFontWeight.bold };
  static readonly amount: TextStyle = { fontSize: '26px', lineHeight: '1.6', fontWeight: AppFontWeight.bold };
  static readonly priceMd: TextStyle = { fontSize: '28px', lineHeight: '1.2', fontWeight: AppFontWeight.bold, letterSpacing: '-0.01em' };
  static readonly price: TextStyle = { fontSize: '22px', lineHeight: '1.2', fontWeight: AppFontWeight.bold, letterSpacing: '-0.01em' };

  // ── اسم «مسكني» في الشعار ──
  static readonly logoSm: TextStyle = { fontSize: '26px', lineHeight: '1', fontWeight: AppFontWeight.bold };
  static readonly logoPill: TextStyle = { fontSize: '28px', lineHeight: '1', fontWeight: AppFontWeight.bold };
  static readonly logoGate: TextStyle = { fontSize: '31px', lineHeight: '1', fontWeight: AppFontWeight.bold };
  static readonly logo: TextStyle = { fontSize: '30px', lineHeight: '1', fontWeight: AppFontWeight.bold };
  static readonly logoLg: TextStyle = { fontSize: '33px', lineHeight: '1', fontWeight: AppFontWeight.bold };
}
