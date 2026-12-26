"use client";

import { useEffect } from "react";
import { PageShell } from "@/components/layout/PageShell";
import Link from "@/components/nav/MarketLink";
import { Button } from "@/components/ui/Button";
import { buttonClass } from "@/components/ui/buttonClass";

/** صفحة لم تُحمَّل: ما حدث، وطريقان للخروج منه. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("Route error:", error); }, [error]);
  return (
    <PageShell title="تعذّر فتح هذه الصفحة" lead="أعد المحاولة، وإن تكرّر ذلك فاكتب لنا ما كنت تفعله.">
      <div className="flex flex-wrap gap-3">
        <Button size="lg" onClick={reset}>أعد المحاولة</Button>
        <Link href="/help" className={buttonClass({ variant: "outline", size: "lg" })}>المساعدة</Link>
      </div>
    </PageShell>
  );
}
