import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/Avatar";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { cn } from "@/lib/utils";

/** صاحب الصفحة على البحر: صورته واسمه وسطر عنه، ثم أفعاله. */
export function ProfileHead({ name, avatar, verified, note, children, large = false }: { name: string; avatar?: string | null; verified?: boolean; note: string; children?: ReactNode; /** اسم صاحب الحساب في صفحته */ large?: boolean }) {
  return (
    <section className="flex flex-wrap items-center gap-x-11 gap-y-5 md:max-xl:max-w-headline-md">
      <div className="flex min-w-0 flex-wrap items-center gap-5">
        <Avatar src={avatar} name={name} className="h-25 w-25 border-4 border-surface shadow-e2" />
        <div className="min-w-0">
          <h1 className={cn("flex items-center gap-2.5 text-textPrimary", large ? "text-hero-panel" : "text-person")}>
            {name}
            {verified && <AppIcons.verifiedCheck weight="Bold" aria-label="حساب موثّق" className="h-7.5 w-7.5 shrink-0 text-primary" />}
          </h1>
          <p className="text-body-lg text-textSecondary">{note}</p>
        </div>
      </div>
      {children && <div className="flex flex-wrap gap-2.5">{children}</div>}
    </section>
  );
}
