import plugin from 'tailwindcss/plugin';
import { AppBrand } from './app_brand';
import { AppColors, AppLightColors, type Brightness } from './app_colors';
import { AppDecorationStyles } from './app_decoration_styles';
import { AppMapStyle } from './app_map_style';
import { AppFontFamily, AppFontWeight } from './app_fonts';
import { AppShadows } from './app_shadows';
import { AppTypography } from './app_typography';

// ─── تحويل القيم إلى متغيّرات CSS ────────────────────────────────────────────
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');
const mix = (a: string, b: string, t: number) =>
  '#' + [1, 3, 5].map((i) => {
    const [x, y] = [a, b].map((h) => parseInt(h.slice(i, i + 2), 16));
    return Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
  }).join('');

/// درجات تكتبها شاشات الويب اليوم (bg-primary-50 وغيرها).
/// كلّها محسوبة من لون واحد، فلا تُكتب درجة باليد.
const scale = (base: string, light: string, dark: string) => ({
  50: mix(light, base, 0.05), 100: mix(light, base, 0.10), 200: mix(light, base, 0.22),
  300: mix(light, base, 0.45), 400: mix(light, base, 0.85), 500: base, 600: mix(base, dark, 0.45),
  700: mix(base, dark, 0.75), 800: dark, 900: mix(dark, '#000000', 0.25),
});

const tokens = (b: Brightness): Record<string, string> => {
  const c = AppColors.of(b);
  const m = AppMapStyle.palette(b);
  const flat: Record<string, string> = {
    primary: c.primary, primaryLight: c.primaryLight, primaryDark: c.primaryDark,
    gold: c.gold, goldLight: c.goldLight, background: c.background, surface: c.surface,
    textPrimary: c.textPrimary, textSecondary: c.textSecondary, textHint: c.textHint, divider: c.divider,
    onPrimary: c.onPrimary, onGold: c.onGold,
    error: AppColors.error, errorTint: c.errorTint, errorText: c.errorText,
    success: AppColors.success, successTint: c.successTint, successText: c.successText,
    warning: AppColors.warning, warningTint: c.warningTint, warningText: c.warningText,
    infoTint: c.infoTint, infoText: c.infoText,
    goldDeep: AppBrand.goldDeep, goldTint: c.goldTint,
    mapLand: m.land, mapNight: AppMapStyle.palette('dark').land, track: c.track, rail: c.rail, mapRoad: m.road, mapRoof: m.roof, mapWall: m.wall, mapWallDeep: m.wallDeep,
    sea: AppBrand.sea, land: AppBrand.land, landLine: AppBrand.landLine, tide: AppBrand.tide, sand: AppBrand.sand, onDark: AppBrand.onDark65, onDarkHigh: AppBrand.onDark90,
  };
  const primary = { ...scale(c.primary, c.surface, c.primaryDark), 50: c.primaryTint, 100: c.primaryTint, 200: c.primarySoft, 300: c.primaryLine };
  for (const [k, v] of Object.entries(primary)) flat[`primary-${k}`] = v;
  for (const [k, v] of Object.entries(scale(c.gold, c.surface, AppBrand.goldDeep))) flat[`gold-${k}`] = v;
  return Object.fromEntries(Object.entries(flat).map(([k, v]) => [`--${k}`, rgb(v)]));
};

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;
const steps = (name: string) => Object.fromEntries([50, 100, 200, 300, 400, 500, 600, 700, 800, 900].map((s) => [s, v(`${name}-${s}`)]));
const status = (n: string) => ({
  DEFAULT: v(n), 50: v(`${n}Tint`), 100: v(`${n}Tint`), 200: v(`${n}Tint`), 500: v(n), 600: v(n), 700: v(`${n}Text`),
});

export abstract class AppLightTheme {
  static readonly theme = {
    colors: {
      primary: { DEFAULT: v('primary'), ...steps('primary') },
      primaryLight: v('primaryLight'), primaryDark: v('primaryDark'),
      gold: { DEFAULT: v('gold'), ...steps('gold') }, goldLight: v('goldLight'), goldDeep: v('goldDeep'), goldTint: v('goldTint'),
      background: v('background'), surface: v('surface'),
      textPrimary: v('textPrimary'), textSecondary: v('textSecondary'), textHint: v('textHint'), divider: v('divider'),
      onPrimary: v('onPrimary'), onGold: v('onGold'),
      mapLand: v('mapLand'), mapNight: v('mapNight'), track: v('track'), mapRoad: v('mapRoad'), mapRoof: v('mapRoof'), mapWall: v('mapWall'), mapWallDeep: v('mapWallDeep'),
      error: v('error'), sea: v('sea'), land: v('land'), landLine: v('landLine'), tide: v('tide'), sand: v('sand'), onDark: v('onDark'), onDarkHigh: v('onDarkHigh'), whatsapp: AppLightColors.whatsapp, facebook: AppLightColors.facebook, telegram: AppLightColors.telegram, switchOff: AppLightColors.switchOff, starOff: AppLightColors.starOff,

      // ── توافق: الأسماء المكتوبة في الشاشات اليوم، تقرأ من نفس المصدر ──
      ink: { DEFAULT: v('textPrimary'), light: v('textSecondary') },
      cream: v('background'),
      border: v('divider'),
      muted: { DEFAULT: v('textHint'), 50: v('background'), 100: v('background'), 200: v('divider'), 500: v('textHint'), 600: v('textSecondary'), 700: v('textSecondary') },
      danger: status('error'),
      success: status('success'),
      warning: { ...status('warning'), 600: v('warningText') },
      info: { DEFAULT: v('infoText'), 50: v('infoTint'), 100: v('infoTint'), 200: v('infoTint'), 500: v('infoText'), 600: v('infoText'), 700: v('infoText') },
    },
    fontFamily: { arabic: AppFontFamily.plexArabic, logo: AppFontFamily.alexandria },
    fontWeight: { light: AppFontWeight.light, normal: AppFontWeight.regular, medium: AppFontWeight.medium, semibold: AppFontWeight.semiBold, bold: AppFontWeight.bold, extrabold: AppFontWeight.bold },
    fontSize: AppTypography.fontSize,
    spacing: AppDecorationStyles.spacing,
    borderRadius: AppDecorationStyles.borderRadius,
    gridAutoColumns: AppDecorationStyles.gridAutoColumns,
    gridTemplateColumns: AppDecorationStyles.gridTemplateColumns,
    gridTemplateRows: AppDecorationStyles.gridTemplateRows,
    borderWidth: { 1.5: '1.5px', 2.5: '2.5px', 3: '3px' },
    minHeight: AppDecorationStyles.minHeight,
    height: AppDecorationStyles.height,
    maxHeight: AppDecorationStyles.maxHeight,
    zIndex: AppDecorationStyles.zIndex,
    maxWidth: AppDecorationStyles.maxWidth,
    keyframes: { 'sheet-up': { from: { transform: 'translateY(24px)', opacity: '0' } } },
    animation: { 'sheet-up': 'sheet-up 0.24s ease-out' },
    boxShadow: {
      card: 'var(--sh-card)', button: 'var(--sh-button)', float: 'var(--sh-float)', panel: 'var(--sh-panel)', raised: 'var(--sh-raised)', sheet: 'var(--sh-sheet)', hair: 'var(--sh-hair)',
      sm: 'var(--sh-hair)', md: 'var(--sh-card)', lg: 'var(--sh-float)', xl: 'var(--sh-float)',
      e1: 'var(--sh-hair)', e2: 'var(--sh-card)', e3: 'var(--sh-float)', e4: 'var(--sh-float)', e5: 'var(--sh-float)',
      'card-hover': 'var(--sh-float)',
    },
    dropShadow: { pin: '0 10px 12px rgba(0, 0, 0, 0.45)' },
    backgroundImage: { scrim: AppBrand.scrim, nightGlow: AppBrand.nightGlow, seaGradient: AppBrand.seaGradient, marketsSea: AppBrand.marketsSea, nightSky: AppBrand.nightSkyGradient, hero: AppBrand.heroGradient, chatBubble: AppBrand.chatBubbleGradient },
  };
}

const shadows = (b: Brightness) => {
  const s = AppShadows.of(b);
  return { '--sh-card': s.card, '--sh-button': s.button, '--sh-float': s.float, '--sh-sheet': s.sheet, '--sh-panel': s.panel, '--sh-raised': s.raised, '--sh-hair': s.hair };
};

/// يكتب متغيّرات الوضعين في الصفحة. الوضع الداكن يعمل حين يحمل html السمة data-theme="dark".
export const AppTheme = plugin(({ addBase, addVariant }) => {
  // فأرة حقيقية: ما يظهر عند المرور يبقى ظاهرًا على شاشات اللمس.
  addVariant('hoverable', '@media (hover: hover)');
  // شاشة تتّسع لعمود جانبيّ كامل من أعلاه.
  addVariant('tall', '@media (min-height: 1300px)');
  addBase({
    ':root': { ...tokens('light'), ...shadows('light'), colorScheme: 'light' },
    '[data-theme="dark"]': { ...tokens('dark'), ...shadows('dark'), colorScheme: 'dark' },
    body: { backgroundColor: 'rgb(var(--background))', color: 'rgb(var(--textPrimary))' },
  });
});
