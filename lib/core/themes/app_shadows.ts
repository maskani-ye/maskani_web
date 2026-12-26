import type { Brightness } from './app_colors';

/// ظلال النظام، متبدّلة مع الثيم. الوصول عبر AppShadows.of(brightness).
export class AppShadows {
  private constructor(private readonly _isLight: boolean) {}

  private static readonly _light = new AppShadows(true);
  private static readonly _dark = new AppShadows(false);

  static of(brightness: Brightness = 'light'): AppShadows {
    return brightness === 'light' ? AppShadows._light : AppShadows._dark;
  }

  /// ظلّ البطاقات الأساسي
  get card() { return this._isLight ? '0 4px 14px rgba(15, 61, 64, 0.08)' : '0 4px 14px rgba(0, 0, 0, 0.30)'; }

  /// ظلّ الزرّ الأساسي
  get button() { return this._isLight ? '0 6px 16px rgba(15, 61, 64, 0.25)' : '0 6px 16px rgba(0, 0, 0, 0.35)'; }

  /// العناصر الطافية: الدبابيس والبطاقات فوق الخريطة
  get float() { return this._isLight ? '0 8px 24px rgba(15, 61, 64, 0.18)' : '0 8px 24px rgba(0, 0, 0, 0.35)'; }

  /// الورقة التي ترتفع فوق البحر
  get sheet() { return this._isLight ? '0 -14px 40px rgba(15, 61, 64, 0.14)' : '0 -14px 40px rgba(0, 0, 0, 0.40)'; }

  /// لوحة البحث وتسجيل الدخول فوق الخريطة
  get raised() { return this._isLight ? '0 14px 44px rgba(15, 61, 64, 0.12)' : '0 14px 44px rgba(0, 0, 0, 0.38)'; }

  /// اللوحة البيضاء فوق الخريطة: اختيار السوق والمدينة، والقوائم المنسدلة
  get panel() { return this._isLight ? '0 24px 60px rgba(15, 61, 64, 0.18)' : '0 24px 60px rgba(0, 0, 0, 0.45)'; }

  /// خطّ شعري
  get hair() { return this._isLight ? '0 1px 3px rgba(0, 0, 0, 0.15)' : '0 1px 3px rgba(0, 0, 0, 0.30)'; }
}
