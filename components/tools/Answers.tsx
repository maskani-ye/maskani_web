import { Grid, Panel } from "@/components/layout/PageShell";

/** سؤال وجوابه في لوحة. */
export const Answer = ({ q, a }: { q: string; a: string }) => (
  <Panel>
    <h2 className="text-h2 text-textPrimary">{q}</h2>
    <p className="mt-1.5 text-body-lg text-textSecondary">{a}</p>
  </Panel>
);

/** إجابات قصيرة جنبًا إلى جنب. */
export const Answers = ({ items, cols }: { items: { q: string; a: string }[]; cols: 2 | 3 }) => <Grid cols={cols}>{items.map((f) => <Answer key={f.q} {...f} />)}</Grid>;
