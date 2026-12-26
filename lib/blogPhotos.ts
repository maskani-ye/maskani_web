/**
 * صورة المقال من موضوعه: المقالات بلا أغلفة، والموضوع في عنوانها.
 * أوّل قاعدة تطابق تفوز، والتصنيف احتياطٌ أخير.
 */
const TOPICS: [RegExp, string[]][] = [
  [/كهرب/, ["electric"]],
  [/سباك|مياه/, ["plumb"]],
  [/مخازن|مستودع|تجاري/, ["store"]],
  [/بناء|مقاول|أساسات|ترميم/, ["site", "worker"]],
  [/أرض|أراض|لبنة|قصبة|معاد|مساح/, ["field", "plans"]],
  [/ملكية|توثيق|تسجيل|موروث|عقد|حقوق/, ["plans", "house"]],
  [/إيجار|استئجار|سكن|شقة/, ["kitchen", "bright", "apt", "dining"]],
  [/استثمار|سوق|ذهب|تمويل|دفعة/, ["tower", "villa"]],
];
const REST = ["house", "sofa", "warm", "cream", "villa", "living"];

/** يضيف `photo` لكل مقال بلا تكرار صورة ما دام في القائمة بديل. `taken` ما تعرضه الصفحة نفسها. */
export function withPhotos<T extends { id: number; title: string; category_display: string; cover_image: string | null }>(articles: T[], taken: string[] = []): (T & { photo: string })[] {
  const used = new Set(taken);
  return articles.map((a) => {
    if (a.cover_image) return { ...a, photo: a.cover_image };
    const topic = (TOPICS.find(([re]) => re.test(a.title)) ?? TOPICS.find(([re]) => re.test(a.category_display)))?.[1] ?? [];
    const free = [...topic, ...REST].find((p) => !used.has(p)) ?? [...topic, ...REST][a.id % (topic.length + REST.length)];
    used.add(free);
    return { ...a, photo: `/photos/${free}.webp` };
  });
}
