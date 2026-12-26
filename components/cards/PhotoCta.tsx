import Link from "@/components/nav/MarketLink";
import { buttonClass } from "@/components/ui/buttonClass";
import { cn } from "@/lib/utils";

interface Cta { photo: string; title: string; text: string; cta: string; href?: string; onClick?: () => void }

function Action({ cta, href, onClick, className }: Pick<Cta, "cta" | "href" | "onClick"> & { className: string }) {
  return href ? <Link href={href} className={className}>{cta}</Link> : <button type="button" onClick={onClick} className={className}>{cta}</button>;
}

const Photo = ({ name }: { name: string }) => <img src={`/photos/${name}.webp`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />;

/** دعوة أفقية: نصٌّ وصورة نصفين. */
export function PhotoHalf({ photo, title, text, cta, href, onClick, dark = false }: Cta & { dark?: boolean }) {
  return (
    <section className={cn("grid flex-1 overflow-hidden rounded-3xl sm:grid-cols-[1.25fr_1fr]", dark ? "bg-primary text-onPrimary" : "border border-divider bg-surface text-textPrimary")}>
      <div className="flex flex-col items-start justify-between gap-4.5 p-7">
        <div>
          <h2 className="text-h2">{title}</h2>
          <p className={cn("mt-1.5 text-body", dark ? "text-onDark" : "text-textSecondary")}>{text}</p>
        </div>
        <Action cta={cta} href={href} onClick={onClick} className={buttonClass({ variant: dark ? "gold" : "soft" })} />
      </div>
      <div className="relative min-h-40"><Photo name={photo} /></div>
    </section>
  );
}

/** دعوة عمودية بجانب القوائم: صورة فوق ونصٌّ تحتها، وتمتدّ بطول القائمة. */
export function PhotoRail({ photo, title, text, cta, href, onClick, className }: Cta & { className?: string }) {
  return (
    <section className={cn("flex flex-col overflow-hidden rounded-3xl bg-primary text-onPrimary", className)}>
      <div className="relative min-h-50 flex-1"><Photo name={photo} /></div>
      <div className="p-6.5">
        <h2 className="text-h2">{title}</h2>
        <p className="mb-5 mt-1.5 text-body text-onDark">{text}</p>
        <Action cta={cta} href={href} onClick={onClick} className={buttonClass({ variant: "gold", fullWidth: true })} />
      </div>
    </section>
  );
}
