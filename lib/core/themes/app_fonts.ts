export abstract class AppFontFamily {
  /// خطّ الواجهة: نفس خطّ التطبيق (IBM Plex Sans Arabic).
  /// الاسم هنا مصدر واحد، وتغييره يسري على الويب كلّه.
  static readonly plexArabic = ['var(--font-plex)', 'var(--font-plex-latin)', 'IBM Plex Sans Arabic', 'system-ui', 'sans-serif'];

  /// خطّ اسم «مسكني» في الشعار وحده.
  static readonly alexandria = ['var(--font-alexandria)', 'Alexandria', 'Tahoma', 'sans-serif'];
}

export abstract class AppFontWeight {
  static readonly light = '300';
  static readonly regular = '400';
  static readonly medium = '500';
  static readonly semiBold = '600';
  static readonly bold = '700';
}
