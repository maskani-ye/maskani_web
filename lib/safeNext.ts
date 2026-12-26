/** وجهة العودة من `?next=`: مسار داخليّ فقط، فـ`//host` و`https://host` يخرجان من الموقع. */
export function safeNext(raw: string | null): string | null {
  return raw && /^\/(?![/\\])/.test(raw) ? raw : null;
}
