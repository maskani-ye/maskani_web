import { AppTextScale, type TextStyle } from './app_text_scale';

const token = (s: TextStyle): [string, Omit<TextStyle, 'fontSize'>] => {
  const { fontSize, ...rest } = s;
  return [fontSize, rest];
};

/// أدوار النصوص كما تكتبها الشاشات: text-h1 و text-body و text-price.
/// الشاشات تختار الدور، والمقاس يأتي من AppTextScale وحده.
export abstract class AppTypography {
  static readonly fontSize = {
    hero: token(AppTextScale.hero),
    display: token(AppTextScale.display),
    headline: token(AppTextScale.headline),
    'hero-panel': token(AppTextScale.heroPanel),
    call: token(AppTextScale.call),
    h1: token(AppTextScale.h1),
    h2: token(AppTextScale.h2),
    h3: token(AppTextScale.textXl2),
    title: token(AppTextScale.textXl),
    'body-lg': token(AppTextScale.textLg),
    body: token(AppTextScale.textBase),
    caption: token(AppTextScale.textSm),
    micro: token(AppTextScale.textXs),
    tiny: token(AppTextScale.tiny),
    small: token(AppTextScale.small),
    label: token(AppTextScale.label),
    figure: token(AppTextScale.figure),
    'figure-lg': token(AppTextScale.figureLg),
    numeral: token(AppTextScale.numeral),
    'numeral-lg': token(AppTextScale.numeralLg),
    'price-lg': token(AppTextScale.priceLg),
    initial: token(AppTextScale.initial),
    result: token(AppTextScale.result),
    plot: token(AppTextScale.plot),
    measure: token(AppTextScale.measure),
    dial: token(AppTextScale.dial),
    person: token(AppTextScale.person),
    lost: token(AppTextScale.lost),
    proof: token(AppTextScale.proof),
    growth: token(AppTextScale.growth),
    'dial-sm': token(AppTextScale.dialSm),
    amount: token(AppTextScale.amount),
    'price-md': token(AppTextScale.priceMd),
    price: token(AppTextScale.price),
    'price-sm': token(AppTextScale.textXl),
    'logo-sm': token(AppTextScale.logoSm),
    'logo-pill': token(AppTextScale.logoPill),
    'logo-gate': token(AppTextScale.logoGate),
    logo: token(AppTextScale.logo),
    'logo-lg': token(AppTextScale.logoLg),
  };
}
