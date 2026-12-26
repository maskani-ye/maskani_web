"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Grid, Section } from "@/components/layout/PageShell";
import { Tag } from "@/components/ui/Tag";
import { api, getErrorMessage } from "@/lib/api";
import { formatNumber } from "@/lib/utils";

type Match<T> = T & { id: number; match_score?: number; match_reason?: string };

/** ترشيح الأنسب للطلب، حين يطلبه صاحبه. */
export function useMatches<T>(path: string) {
  const [matches, setMatches] = useState<Match<T>[] | null>(null);
  const [matching, setMatching] = useState(false);
  const match = async () => {
    setMatching(true);
    try {
      const { data } = await api.get<{ matches: Match<T>[] }>(`${path}/matches/`);
      setMatches(data.matches ?? []);
      if (!data.matches?.length) toast("لا يوجد ما يناسب طلبك الآن. نخبرك حين يصل.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setMatching(false);
    }
  };
  return { matches, matching, match };
}

export function Matches<T>({ title, cols, items, children }: { title: string; cols: 3 | 4; items: Match<T>[]; children: (item: Match<T>) => ReactNode }) {
  return (
    <Section title={title}>
      <Grid cols={cols}>
        {items.map((m) => (
          <div key={m.id} className="flex flex-col gap-2">
            <p className="flex items-center gap-2 text-caption text-textSecondary">
              <Tag tone="soft">{`يطابق ${formatNumber(m.match_score ?? 0)}%`}</Tag>
              <span className="line-clamp-1">{m.match_reason}</span>
            </p>
            {children(m)}
          </div>
        ))}
      </Grid>
    </Section>
  );
}
