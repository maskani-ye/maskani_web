// ─── Light palette: ثوابت اللون للوضع الفاتح ────────────────────────────────
export abstract class AppLightColors {
  static readonly primary = '#0F3D40';
  static readonly primaryLight = '#2C7376';
  static readonly primaryDark = '#082A2C'; // تمرير وعمق
  static readonly gold = '#F5AE3D'; // أكسنت الهوية
  static readonly goldLight = '#FACB7D';
  static readonly background = '#F4F7F6';
  static readonly surface = '#FFFFFF';
  static readonly textPrimary = '#10201F';
  static readonly textSecondary = '#46585A';
  static readonly textHint = '#5C6C6D';
  static readonly divider = '#E0E8E6';
  static readonly whatsapp = '#25D366';
  static readonly facebook = '#1877F2';
  /// مفتاح مطفأ
  static readonly switchOff = '#B4C1BF';
  /// نجمة لم تُختر
  static readonly starOff = '#C6D3D0';
  static readonly telegram = '#229ED9';
}

// ─── Dark palette: ثوابت اللون للوضع الداكن ─────────────────────────────────
export abstract class AppDarkColors {
  static readonly primary = '#8FCBC8';
  static readonly primaryLight = '#B9E0DE';
  static readonly primaryDark = '#6FB3B0';
  static readonly gold = '#F5AE3D';
  static readonly goldLight = '#FACB7D';
  static readonly background = '#071F21';
  static readonly surface = '#0E2E31';
  static readonly textPrimary = '#EDF5F3';
  static readonly textSecondary = '#BCCECB';
  static readonly textHint = '#97ACA9';
  static readonly divider = '#21484B';
}

export type Brightness = 'light' | 'dark';

interface AppColorsInit {
  primary: string;
  primaryLight: string;
  primaryDark: string;
  gold: string;
  goldLight: string;
  background: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  textHint: string;
  divider: string;
}

// ─── Adaptive wrapper: يُستخدم في طريقة of(brightness) ──────────────────────
export class AppColors {
  private constructor(
    private readonly c: AppColorsInit,
    readonly isLight: boolean,
  ) {}

  get primary() { return this.c.primary; }
  get primaryLight() { return this.c.primaryLight; }
  get primaryDark() { return this.c.primaryDark; }
  get gold() { return this.c.gold; }
  get goldLight() { return this.c.goldLight; }
  get background() { return this.c.background; }
  get surface() { return this.c.surface; }
  get textPrimary() { return this.c.textPrimary; }
  get textSecondary() { return this.c.textSecondary; }
  get textHint() { return this.c.textHint; }
  get divider() { return this.c.divider; }

  /// درجات الأساسي على السطح الأبيض: وسم وقرص أيقونة، ثم صورة شخص، ثم إطار متقطّع
  get primaryTint() { return this.isLight ? '#E6F0EE' : '#17393C'; }
  get primarySoft() { return this.isLight ? '#D6E6E3' : '#1E4547'; }
  get primaryLine() { return this.isLight ? '#9DB9B5' : '#3A6B6D'; }
  /// مجرى المنزلق، ثم مجرى المبدّل بين خيارين
  get rail() { return this.isLight ? '#DCE6E4' : '#21484B'; }
  get track() { return this.isLight ? '#E2EBE9' : '#17393C'; }

  // ── أسماء مشتقّة: نفس getters التطبيق ──
  get card() { return this.surface; }
  get border() { return this.divider; }
  get field() { return this.background; }
  get onPrimary() { return this.isLight ? '#FFFFFF' : AppLightColors.primaryDark; }
  get onGold() { return AppLightColors.textPrimary; }
  get errorTint() { return this.isLight ? '#FDE9E7' : '#43201D'; }
  get errorText() { return this.isLight ? '#A3271C' : '#F5B5AE'; }
  get successTint() { return this.isLight ? '#E3F3EA' : '#143B2B'; }
  get successText() { return this.isLight ? '#1B6B47' : '#9ADBB8'; }
  get goldTint() { return this.isLight ? '#FFF6E4' : '#2E2A17'; }
  get warningTint() { return this.isLight ? '#FFF0D3' : '#3F2F10'; }
  get warningText() { return this.isLight ? '#6B4600' : '#FACB7D'; }
  get infoTint() { return this.isLight ? '#E6F0EE' : '#17393C'; }
  get infoText() { return this.isLight ? '#0F3D40' : '#B9E0DE'; }

  // ثوابت مستقلّة عن الثيم (لا تتغيّر بين الأوضاع)
  static readonly error = '#B3372B';
  static readonly success = '#1F7A51';
  static readonly warning = '#F5AE3D';

  // ألوان الرسوم في لوحة الإدارة: ترتيب ثابت لا يتبدّل
  static readonly chart = ['#008E88', '#C97A0E', '#4A66B8', '#C2453A'];

  private static readonly _light = new AppColors(AppLightColors, true);
  private static readonly _dark = new AppColors(AppDarkColors, false);

  // نقطة الدخول الموحّدة
  static of(brightness: Brightness = 'light'): AppColors {
    return brightness === 'dark' ? AppColors._dark : AppColors._light;
  }
}
