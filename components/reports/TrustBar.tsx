/** كم من المصوّتين يصدّقون البلاغ. */
export function TrustBar({ percent }: { percent: number | null }) {
  return (
    <span aria-hidden className="block h-3 overflow-hidden rounded-xl bg-background">
      <svg className="block h-full w-full -scale-x-100 fill-primary"><rect width={`${percent ?? 0}%`} height="100%" rx="6" /></svg>
    </span>
  );
}
