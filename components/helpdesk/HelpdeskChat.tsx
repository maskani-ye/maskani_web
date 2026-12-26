"use client";

// رسائل مركز المساعدة: شكل واحد لصفحة المساعدة ولوحة الإدارة، بفقاعات محادثات
// المنصّة نفسها. المساعد الآليّ يعرض خيارات وبطاقات، و`readOnly` يعطّلها للإدارة.
import type { ReactNode } from "react";
import { Bubble } from "@/components/chat/Bubble";
import { buttonClass } from "@/components/ui/buttonClass";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { cn } from "@/lib/utils";

export { TypingDots } from "@/components/chat/Bubble";

export interface HdBtn { id: string; label: string; style: string; icon: string; has_action: boolean; is_item_action: boolean }
export interface HdCard { id: string; label: string; subtitle?: string; image?: string | null; buttons?: HdBtn[]; [k: string]: unknown }
export interface Envelope {
  type: string; node_key?: string; title?: string; body?: string; seq?: number;
  buttons?: HdBtn[]; cards?: HdCard[]; note?: string; ok?: boolean; button_id?: string; item_id?: string;
}
export interface HdMessage { id: number; sender: string; payload: Envelope }

interface Handlers {
  onButton?: (b: HdBtn, itemId?: string) => void;
  onConfirm?: (yes: boolean) => void;
  busy?: boolean;
  isLatest: boolean;
  readOnly?: boolean;
}

const ROW = "flex min-h-tap w-full items-center gap-2.5 rounded-xl bg-surface px-3.5 py-2 text-start text-body font-semibold text-textPrimary transition-colors hover:bg-primary-200 disabled:cursor-default disabled:opacity-60 disabled:hover:bg-surface";
const Arrow = () => <AppIcons.altArrowLeft aria-hidden className="ms-auto h-4.5 w-4.5 shrink-0 text-textHint" />;

const Status = ({ Icon, tone, children }: { Icon: AppIcons.Icon; tone: string; children: ReactNode }) => (
  <p className="flex items-start gap-2.5"><Icon weight="Bold" aria-hidden className={cn("mt-0.5 h-5 w-5 shrink-0", tone)} /><span>{children}</span></p>
);

/** صفّ رسالة: الزائر جهة البداية، والمساعد والفريق جهة النهاية. */
export function HelpdeskMessageRow({ m, ...h }: { m: HdMessage } & Handlers) {
  const e = m.payload;
  if (m.sender === "user" || e.type === "user_text") return <div className="flex flex-col"><Bubble mine className="whitespace-pre-wrap">{e.body}</Bubble></div>;
  return (
    <div className="flex flex-col gap-1">
      {m.sender === "agent" && <span className="inline-flex items-center gap-1.5 self-end text-caption font-semibold text-primary"><AppIcons.headphonesRound aria-hidden className="h-4 w-4" />فريق مسكني</span>}
      <Reply e={e} {...h} />
    </div>
  );
}

function Reply({ e, onButton, onConfirm, busy, isLatest, readOnly }: { e: Envelope } & Handlers) {
  const text = [e.title, e.body].filter(Boolean).join("\n");
  // الخيارات تبقى ظاهرة ومعطّلة بعد تجاوزها، فلا يُعاد فعل خطوة ماضية.
  const disabled = !isLatest || !!readOnly || !!busy;
  const options = (e.buttons ?? []).filter((b) => !b.is_item_action);

  if (e.type === "handoff") return <p className="self-center rounded-pill bg-primary-100 px-4.5 py-2 text-center text-caption font-semibold text-primary">{e.body || "جارٍ تحويلك إلى موظّف الدعم…"}</p>;
  if (e.type === "action_result") {
    return <Bubble>{e.ok ? <Status Icon={AppIcons.checkCircle} tone="text-success">{e.body}</Status> : <Status Icon={AppIcons.dangerTriangle} tone="text-danger">{e.body}</Status>}</Bubble>;
  }
  if (e.type === "confirm") {
    return (
      <Bubble wide>
        <Status Icon={AppIcons.dangerCircle} tone="text-primary"><b className="font-semibold">{e.body}</b></Status>
        <div className="mt-3 flex gap-2">
          <button type="button" disabled={disabled} onClick={() => onConfirm?.(true)} className={buttonClass({ size: "sm", className: "min-h-tap flex-1" })}>نعم، تابع</button>
          <button type="button" disabled={disabled} onClick={() => onConfirm?.(false)} className={buttonClass({ variant: "white", size: "sm", className: "min-h-tap flex-1" })}>لا</button>
        </div>
      </Bubble>
    );
  }

  const cards = e.type === "list" ? e.cards ?? [] : null;
  return (
    <Bubble wide={!!cards || options.length > 0}>
      {text && <p className={cn("whitespace-pre-wrap", options.length > 0 && "font-semibold")}>{text}</p>}
      {e.note && <p className="mt-1 text-caption text-textSecondary">{e.note}</p>}
      {cards && (cards.length ? (
        <div className="mt-2.5 flex flex-col gap-2">{cards.map((c) => <Item key={c.id} c={c} onButton={onButton} disabled={disabled} />)}</div>
      ) : <p className="mt-1 text-body text-textSecondary">لا عناصر متاحة الآن.</p>)}
      {options.length > 0 && (
        <div className="mt-2.5 flex flex-col gap-1.5">
          {options.map((b) => <button key={b.id} type="button" disabled={disabled} onClick={() => onButton?.(b)} className={ROW}>{b.label}<Arrow /></button>)}
        </div>
      )}
    </Bubble>
  );
}

const HIDDEN = ["id", "label", "buttons", "image", "subtitle"];

/** عنصر من حساب الزائر: زرّ واحد يجعل البطاقة كلّها زرًّا، وأكثر من زرّ يُكتب تحتها. */
function Item({ c, onButton, disabled }: { c: HdCard; onButton?: Handlers["onButton"]; disabled: boolean }) {
  const buttons = c.buttons ?? [];
  const note = c.subtitle || Object.entries(c).filter(([k, v]) => !HIDDEN.includes(k) && (typeof v === "string" || typeof v === "number")).map(([, v]) => v).slice(0, 2).join("، ");
  const inside = (
    <>
      {c.image && <img src={c.image} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover" />}
      <span className="min-w-0 flex-1"><span className="block truncate">{c.label}</span>{note && <span className="block truncate text-caption font-normal text-textSecondary">{note}</span>}</span>
    </>
  );
  if (buttons.length === 1) return <button type="button" disabled={disabled} onClick={() => onButton?.(buttons[0], c.id)} className={ROW}>{inside}<Arrow /></button>;
  return (
    <div className="rounded-xl bg-surface p-2.5 text-body font-semibold">
      <div className="flex items-center gap-2.5">{inside}</div>
      {buttons.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {buttons.map((b) => <button key={b.id} type="button" disabled={disabled} onClick={() => onButton?.(b, c.id)} className={buttonClass({ variant: "soft", size: "sm" })}>{b.label}</button>)}
        </div>
      )}
    </div>
  );
}
