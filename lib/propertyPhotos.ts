/**
 * صورة توضيحية لعقارٍ بلا صور: من نوعه، وثابتة بمعرّفه. ومعها دائماً وسم
 * «صورة توضيحية»، فلا يظنّها أحد صورة العقار نفسه.
 */
const KINDS: [RegExp, string[]][] = [
  [/أرض|مزرعة/, ["plot"]],
  [/مستودع|مخزن|هنجر/, ["store"]],
  [/محل|تجاري|عمارة|مجمع|برج/, ["tower"]],
  [/بيت|فيلا|شاليه|استراحة|دوبلكس/, ["house", "villa"]],
];
const ROOMS = ["cream", "living", "sofa", "dining", "apt", "bright", "warm"];

/** معرض توضيحيّ يبدأ بالصورة التي تظهر على البطاقة نفسها. */
export function propertyGallery(id: number, typeName: string): string[] {
  const first = propertyPhoto(id, typeName);
  const rest = /شقة|غرف|بيت|فيلا|دوبلكس|شاليه|استراحة/.test(typeName) ? ["living", "dining", "kitchen", "bed", "cream"].map((n) => `/photos/${n}.webp`).filter((p) => p !== first) : [];
  return [first, ...rest].slice(0, 5);
}

export function propertyPhoto(id: number, typeName: string): string {
  const list = KINDS.find(([re]) => re.test(typeName))?.[1] ?? ROOMS;
  return `/photos/${list[id % list.length]}.webp`;
}
