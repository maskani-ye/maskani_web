"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { MoreFields, Textarea } from "@/components/forms/fields";
import { Panel, PanelTitle } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PhoneField } from "@/components/ui/PhoneField";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/context/AuthContext";
import { useCity } from "@/context/CityContext";
import { api, getErrorMessage } from "@/lib/api";
import type { User } from "@/types";

/** بياناتي: ما يراه غيري منّي. البريد من جوجل فلا يُعدَّل هنا. */
export function ProfileForm({ user }: { user: User }) {
  const { refreshUser } = useAuth();
  const { cities } = useCity();
  const [form, setForm] = useState({ full_name: "", bio: "", phone: "", city: "" });
  const [state, setState] = useState<"idle" | "busy" | "saved">("idle");
  useEffect(() => { setForm({ full_name: user.full_name, bio: user.bio ?? "", phone: user.phone ?? "", city: user.city ? String(user.city) : "" }); }, [user]);
  const set = (patch: Partial<typeof form>) => { setForm((f) => ({ ...f, ...patch })); setState("idle"); };

  // مدينته قد تكون في سوق غير الذي يتصفّحه الآن.
  const options = cities.map((c) => ({ value: c.id, label: c.name_ar }));
  if (user.city && !cities.some((c) => c.id === user.city)) options.unshift({ value: user.city, label: user.city_name ?? "" });

  const save = async () => {
    setState("busy");
    try {
      await api.patch("/auth/me/", { full_name: form.full_name.trim(), bio: form.bio, ...(form.phone.trim() && { phone: form.phone.trim() }), ...(form.city && { city: Number(form.city) }) });
      await refreshUser();
      setState("saved");
    } catch (err) {
      setState("idle");
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <Panel>
      <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <PanelTitle>بياناتي</PanelTitle>
        <div className="mt-3.5 grid gap-x-3 gap-y-4 md:grid-cols-2">
          <Input label="الاسم" required={false} value={form.full_name} onChange={(e) => set({ full_name: e.target.value })} />
          <Select label="المدينة" placeholder="اختر مدينتك" options={options} value={form.city} onChange={(e) => set({ city: e.target.value })} />
        </div>
        <Textarea className="mt-4" label="نبذة عنك" placeholder="ما الذي تعرضه أو تبحث عنه؟" rows={3} value={form.bio} onChange={(e) => set({ bio: e.target.value })} />
        <MoreFields title="رقم الهاتف والبريد" open={!!user.profile_incomplete}>
          <PhoneField label="رقم الهاتف" value={form.phone} onChange={(phone) => set({ phone })} hint="ليصلك من يهمّه عقارك." />
          <Input label="البريد" value={user.email ?? ""} dir="ltr" readOnly disabled hint="من حساب جوجل الذي دخلت به." />
        </MoreFields>
        <Button type="submit" variant="gold" fullWidth loading={state === "busy"} disabled={!form.full_name.trim()} className="mt-4">{state === "saved" ? "حُفظت التغييرات" : "حفظ التغييرات"}</Button>
      </form>
    </Panel>
  );
}
