"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api, getErrorMessage } from "@/lib/api";

/** قائمة خاصّة بصاحبها: أوّل صفحة منها وعددها، أو null ريثما تصل. `quiet` لما لا تتعطّل الصفحة بغيابه. */
export function useList<T>(path: string, { enabled = true, limit = 20, quiet = false, params }: { enabled?: boolean; limit?: number; quiet?: boolean; params?: Record<string, string | number> } = {}) {
  const [items, setItems] = useState<T[] | null>(null);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const key = JSON.stringify(params ?? {});

  const load = useCallback(async (at = 0) => {
    try {
      const { data } = await api.get<{ results: T[]; count: number } | T[]>(path, { params: { offset: at, limit, ...JSON.parse(key) } });
      const list = Array.isArray(data) ? data : data.results ?? [];
      setItems(list);
      setTotal(Array.isArray(data) ? list.length : data.count ?? list.length);
      setOffset(at);
    } catch (err) {
      setItems((old) => old ?? []);
      if (!quiet) toast.error(getErrorMessage(err));
    }
  }, [path, limit, quiet, key]);

  useEffect(() => { if (enabled) void load(0); }, [enabled, load]);
  return { items, total, offset, load, setItems };
}
