import { cn } from "@/lib/utils";

/** مفتاح تشغيل وإيقاف. اسمه يصف ما يشغّله. */
export function Switch({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button" role="switch" aria-label={label} aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
      className={cn("my-1.5 h-8 w-13 shrink-0 rounded-full p-0.75 transition-colors disabled:opacity-50", checked ? "bg-primary" : "bg-switchOff")}
    >
      <span className={cn("block h-6.5 w-6.5 rounded-full bg-surface shadow-hair transition-transform", checked && "-translate-x-5")} />
    </button>
  );
}
