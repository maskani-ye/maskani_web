const RULES = [
  { title: "عاين قبل أن تدفع", text: "لا عربون قبل أن تدخل العقار بنفسك." },
  { title: "اطلب ما يثبت الملكية", text: "وقارن الاسم ببطاقة من أمامك." },
  { title: "ادفع بحضور شهود", text: "واكتب المبلغ وسببه في ورقة موقّعة." },
];

/** ثلاث قواعد تحت كل ما يخصّ البلاغات. */
export function RulesBand() {
  return (
    <section className="mt-6 rounded-3xl bg-primary p-7.5 md:mt-9 text-onPrimary">
      <h2 className="text-h2">ثلاث قواعد تحميك</h2>
      <ol className="mt-5 grid gap-6 min-[901px]:grid-cols-3">
        {RULES.map((r, i) => (
          <li key={r.title} className="flex items-start gap-4">
            <b aria-hidden className="text-numeral text-gold">{i + 1}</b>
            <span><b className="block text-title">{r.title}</b><span className="text-body text-onDark">{r.text}</span></span>
          </li>
        ))}
      </ol>
    </section>
  );
}
