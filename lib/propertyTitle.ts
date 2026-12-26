import { westernDigits } from "@/lib/digits";

/**
 * «شقة ٤ غرف للإيجار — خلف فندق الفخامة، إب» عنوان ومكان في جملة واحدة: يُعرض
 * العنوان سطراً والمكان سطراً، بأرقام الواجهة.
 */
export function titleAndPlace(p: { title: string; city_name?: string | null; neighborhood?: string | null; neighborhood_name?: string | null }): { title: string; place: string } {
  const [title, ...rest] = westernDigits(p.title).replace(/\s*\([^)]*\)/, "").split(/\s+[—–]\s+/);
  const known = [p.neighborhood_name || p.neighborhood, p.city_name].filter(Boolean).join("، ");
  const said = rest.join("، ");
  return { title, place: said && said.length > known.length ? said : known };
}
