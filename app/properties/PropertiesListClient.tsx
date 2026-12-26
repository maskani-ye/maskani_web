"use client";

import { useState, useEffect, useCallback, useMemo, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { api, getErrorMessage } from "@/lib/api";
import { endpoints as ep } from "@/lib/endpoints";
import { countText, CURRENCIES, DEFAULT_CURRENCY, formatNumber, offerTypeLabels } from "@/lib/utils";
import type { Property, City, PaginatedResponse } from "@/types";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Grid, Panel, Shell, Sheet } from "@/components/layout/PageShell";
import { BrowseBar, FilterChips } from "@/components/browse/BrowseBar";
import { AddTile } from "@/components/cards/AddTile";
import { PropertyCard, PropertyCardSkeleton } from "@/components/properties/PropertyCard";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { useAuthGate } from "@/context/AuthGate";
import { useCity } from "@/context/CityContext";
import { useCountry } from "@/context/CountryContext";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbList, sectionLabel } from "@/lib/seo";
import { toast } from "sonner";
import { AdSlot } from "@/components/ads/AdSlot";
import { AD_SLOTS } from "@/lib/ads";
import { BrowseMap } from "@/components/map";
import { useWide } from "@/lib/hooks/useWide";
import { cityCoords, STREET_ZOOM, YEMEN_CENTER } from "@/components/map/constants";

/** ما يستخرجه الخادم من جملة البحث */
interface AiFilters {
  city?: number;
  offer_type?: string;
  rooms?: number;
  price_min?: number;
  price_max?: number;
  area_min?: number;
  area_max?: number;
  search?: string;
}

const OFFER_TYPE_OPTS = [
  { value: "sale", label: "للبيع" },
  { value: "rent_monthly", label: "إيجار شهري" },
  { value: "rent_yearly", label: "إيجار سنوي" },
  { value: "rent_daily", label: "إيجار يومي" },
];

interface TypeRow { id: number; name_ar: string; slug: string }

/** أبواب التصفّح في صفّ البحث. بقية الأنواع في الفلاتر. */
const CHIPS = [
  { slug: "apartment", label: "شقق" },
  { slug: "house", label: "بيوت" },
  { slug: "land", label: "أراضٍ" },
  { slug: "commercial", label: "تجاري" },
  { slug: "warehouse", label: "مستودعات" },
];

function PropertiesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { requireAuth } = useAuthGate();
  const { cityId, setCity } = useCity();
  // كل قائمة محصورة بدولة الزائر: سوق واحد في الشاشة لا خليط أسواق.
  const { code: countryCode, country } = useCountry();

  const [properties, setProperties] = useState<Property[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [cities, setCities] = useState<City[]>([]);
  const [types, setTypes] = useState<TypeRow[]>([]);
  const propertyTypeOpts = useMemo(() => types.map((t) => ({ value: String(t.id), label: t.name_ar })), [types]);
  const [hovered, setHovered] = useState<number | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [favorites, setFavorites] = useState<Set<number>>(new Set());
  /**
   * ⚠️ **لا مبدّل عرض — الخريطة والشبكة معاً دائماً**: الباحث يريد أن يرى أين يقع
   * ما يقرأ سعره. وخريطةٌ واحدة تُركَّب بحسب العرض، لا اثنتان تجلبان معاً.
   */
  const isWide = useWide();

  const [filters, setFilters] = useState({
    search: searchParams.get("search") || "",
    property_type: searchParams.get("property_type") || "",
    // الحيّ يتبع المدينة: يُصفَّر تلقائياً عند تبديلها كي لا يبقى فلترٌ من
    // مدينة أخرى فيُظهر «لا نتائج» بلا سبب مفهوم.
    neighborhood_ref: searchParams.get("neighborhood_ref") || "",
    offer_type: searchParams.get("offer_type") || "",
    price_min: searchParams.get("price_min") || "",
    price_max: searchParams.get("price_max") || "",
    // عملة المدى السعري — يفسّرها الخادم ويحوّلها قبل المقارنة، فلا تُقارَن
    // عملات مختلفة على رقمها الخام.
    price_currency: searchParams.get("price_currency") || DEFAULT_CURRENCY,
    rooms_min: searchParams.get("rooms_min") || "",
    has_parking: searchParams.get("has_parking") || "",
    has_elevator: searchParams.get("has_elevator") || "",
    furnishing: searchParams.get("furnishing") || "",
    ordering: searchParams.get("ordering") || "-created_at",
  });

  // ما يُكتب في حقل البحث — يُعتمد بعد توقّف الكتابة، فلا طلبٌ مع كل حرف.
  const [query, setQuery] = useState(filters.search);
  const [thinking, setThinking] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((p) => (p.search === query ? p : { ...p, search: query }));
      setPage(1);
    }, 450);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    api.get("/cities/", { params: countryCode ? { country: countryCode } : {} })
      .then((r) => setCities(r.data.results ?? [])).catch(() => {});
    // أنواع العقارات من المرجع المُدار — نفلتر بالمعرّف (id) لا بالاسم/enum.
    api.get<{ results?: TypeRow[] } | TypeRow[]>("/properties/property-types/")
      .then((r) => {
        setTypes(Array.isArray(r.data) ? r.data : r.data.results ?? []);
      })
      .catch(() => {});
  }, []);

  // المدينة يملكها السياق العام (CityContext) — مصدر واحد. عند فتح الصفحة برابط
  // يحمل ?city=، نتبنّاه كمدينة عامة مرّة واحدة ليتزامن مع الشريط العلوي.
  useEffect(() => {
    const urlCity = searchParams.get("city");
    if (urlCity && urlCity !== cityId) setCity(urlCity, "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // أحياء المدينة المختارة — أدقّ نيّة بحثية عندنا: من يبحث عن «شقة في حدّة»
  // لا يريد صنعاء كلّها. المنافسون (Bayut · عقار) يعرضونها بعدّاداتها.
  const [hoods, setHoods] = useState<{ id: number; name: string; properties_count?: number }[]>([]);
  useEffect(() => {
    if (!cityId) { setHoods([]); return; }
    let alive = true;
    api.get("/cities/neighborhoods/", { params: { city: cityId, limit: 1000 } })
      .then((r) => {
        if (!alive) return;
        const list = Array.isArray(r.data) ? r.data : r.data.results ?? [];
        setHoods(list);
      })
      .catch(() => { if (alive) setHoods([]); });
    return () => { alive = false; };
  }, [cityId]);

  // تبديل المدينة يُسقط حيّها المختار — وإلا فلترنا بحيٍّ لا ينتمي إليها.
  //
  // ⚠️ **لكنّه كان يُسقط أيضاً حيّاً جاء في الرابط.** الأثر يعمل عند التركيب
  // كذلك، ثمّ مرّةً ثانية حين تُتبنّى `?city=` من العنوان — فمن فتح
  // `/properties?city=59&neighborhood_ref=4540` قادماً من صفحة حيّه يرى
  // **المحافظة كلّها** لا حيّه. وهو القادم من بحث جوجل بالضبط: يبحث عن «حي
  // الطوابق» فيصل إلى محافظةٍ كاملة لا يعرف فيها موضعه.
  //
  // فالإسقاط لتبديلٍ حقيقيّ: من مدينةٍ سابقة **غير فارغة** إلى غيرها. التركيب
  // وأوّل تبنٍّ للعنوان ليسا تبديلاً.
  const prevCity = useRef<string | null>(null);
  useEffect(() => {
    const before = prevCity.current;
    prevCity.current = cityId;
    if (before === null || before === "" || before === cityId) return;
    setFilters((f) => (f.neighborhood_ref ? { ...f, neighborhood_ref: "" } : f));
  }, [cityId]);

  const fetchProperties = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { offset: String((page - 1) * 20), limit: "20" };
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
      if (cityId) params.city = cityId;
      if (countryCode) params.country = countryCode;
      const { data } = await api.get<PaginatedResponse<Property>>("/properties/", { params });
      setProperties(data.results);
      setTotal(data.count);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters, page, cityId, countryCode]);

  useEffect(() => { fetchProperties(); }, [fetchProperties]);

  // إعادة الصفحة للأولى عند تبديل المدينة العامة (من الشريط أو الفلتر)
  useEffect(() => { setPage(1); }, [cityId, countryCode]);

  const saveSearch = async () => {
    if (!requireAuth()) return;
    const clean: Record<string, string> = {};
    Object.entries(filters).forEach(([k, v]) => {
      if (v && k !== "ordering") clean[k] = v;
    });
    if (cityId) clean.city = cityId;
    try {
      await api.post("/properties/saved-searches/", { name: "", filters: clean, notify: true });
      toast.success("تم حفظ البحث. سنُنبّهك بالمطابقات الجديدة.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters((p) => ({ ...p, [key]: value }));
    setPage(1);
  };

  // تطبيق فلاتر البحث الذكي (جملة عربية → فلاتر)
  const applyAiFilters = (f: AiFilters) => {
    if (f.city) setCity(String(f.city), "");
    setFilters((p) => ({
      ...p,
      offer_type: f.offer_type ?? p.offer_type,
      rooms_min: f.rooms != null ? String(f.rooms) : p.rooms_min,
      price_min: f.price_min != null ? String(f.price_min) : p.price_min,
      price_max: f.price_max != null ? String(f.price_max) : p.price_max,
      search: f.search ?? "",
    }));
    setQuery(f.search ?? "");
    setPage(1);
  };

  /** حقلٌ واحد: كلمةٌ تبحث في العناوين والأحياء، وجملةٌ تُفهم وتصير فلاتر. */
  const submitSearch = async () => {
    const q = query.trim();
    if (q.split(/\s+/).length < 3) { setFilters((p) => ({ ...p, search: q })); return; }
    setThinking(true);
    try {
      const { data } = await api.post<{ filters: AiFilters }>(ep.aiSearchFilters, { query: q });
      if (Object.keys(data.filters ?? {}).length) applyAiFilters(data.filters);
      else toast.info("لم نفهم الجملة. اذكر المدينة والنوع والسعر.");
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setThinking(false); }
  };

  const resetFilters = () => {
    setFilters((p) => ({
      ...p,
      property_type: "", offer_type: "", neighborhood_ref: "", price_min: "", price_max: "",
      price_currency: DEFAULT_CURRENCY,
      rooms_min: "", has_parking: "", has_elevator: "", furnishing: "",
    }));
    if (cityId) setCity("", "");
    setPage(1);
  };

  const inChips = (id: string) => CHIPS.some((c) => types.some((t) => t.slug === c.slug && String(t.id) === id));
  // عدد الفلاتر الفعّالة (عدا البحث النصّي والترتيب) — لعرض شارة/إعادة تعيين.
  const activeFilterCount =
    Object.entries(filters).filter(([k, v]) => v && k !== "search" && k !== "ordering" && k !== "price_currency" && !(k === "property_type" && inChips(v))).length;

  /**
   * الفلاتر النشطة كرقائق تُقرأ وتُزال بنقرة — كما في المرجع.
   *
   * ⚠️ **الشارة الرقمية وحدها لا تكفي**: «الفلاتر ③» تقول إن شيئاً يُخفي نتائج
   * ولا تقول ما هو، فيبقى الزائر أمام قائمة قصيرة لا يعرف سببها. الرقاقة تسمّي
   * الفلتر وتُزيله في نقرة واحدة.
   */
  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; clear: () => void }[] = [];
    // المدينة في الترويسة وفي عنوان الصفحة، والنوع ظاهر في صفّ الأبواب: لا يُكرَّران هنا.
    const LABELS: Record<string, (v: string) => string> = {
      offer_type: (v) => offerTypeLabels[v as keyof typeof offerTypeLabels] ?? v,
      property_type: (v) => propertyTypeOpts.find((o) => o.value === v)?.label ?? v,
      rooms: (v) => `${formatNumber(Number(v))} غرف`,
      bathrooms: (v) => `${formatNumber(Number(v))} حمّامات`,
      price_min: (v) => `من ${formatNumber(Number(v))}`,
      price_max: (v) => `إلى ${formatNumber(Number(v))}`,
      area_min: (v) => `مساحة من ${formatNumber(Number(v))}`,
      area_max: (v) => `مساحة إلى ${formatNumber(Number(v))}`,
      furnishing: (v) => v,
      status: (v) => v,
      // ⚠️ **الحيّ كان يظهر رقماً خاماً**: «٦١١٠» بدل «ارض اللواء». والقادم من
      // بحث جوجل يصل بالحيّ في رابطه، فأوّل ما يراه رقمُ قاعدة بيانات لا اسم
      // مكانه. وقائمة الأحياء تصل بعد الفلتر، فحتى تصل يُعرَض «حيّ» لا الرقم.
      neighborhood_ref: (v) => hoods.find((h) => String(h.id) === v)?.name ?? "حيّ",
    };
    Object.entries(filters).forEach(([k, v]) => {
      if (!v || k === "search" || k === "ordering" || k === "price_currency") return;
      const label = LABELS[k]?.(v) ?? v;
      chips.push({ key: k, label, clear: () => handleFilterChange(k, "") });
    });
    return chips;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, cityId, cities, propertyTypeOpts, hoods]);

  const toggleFavorite = async (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    if (!requireAuth()) return;
    try {
      const { data } = await api.post(`/social/favorites/${id}/toggle/`);
      setFavorites((prev) => {
        const next = new Set(prev);
        if (data.favorited) next.add(id);
        else next.delete(id);
        return next;
      });
      toast.success(data.message);
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  const totalPages = Math.ceil(total / 20);

  // ── مركز الخريطة: إحداثيات صريحة من الرابط، ثم الإحداثيات الحقيقية للمدينة
  //    المختارة من الـ API، ثم البحث بالاسم كاحتياطي، ثم صنعاء ──
  const latParam = parseFloat(searchParams.get("lat") || "");
  const lngParam = parseFloat(searchParams.get("lng") || "");
  const selectedCity = cities.find((c) => String(c.id) === cityId);
  const cityLat = selectedCity?.latitude != null ? parseFloat(selectedCity.latitude) : NaN;
  const cityLng = selectedCity?.longitude != null ? parseFloat(selectedCity.longitude) : NaN;
  const cityRealCoords: [number, number] | null =
    Number.isFinite(cityLat) && Number.isFinite(cityLng) ? [cityLat, cityLng] : null;
  /**
   * إحداثيّات نتائج الصفحة الحالية — تُلائم الخريطةُ نفسَها عليها.
   *
   * ⚠️ **العقارات بلا إحداثيّات لا تدخل**: صفرٌ في `latitude` ليس موقعاً بل
   * غيابُه، وإدخاله يسحب الخريطة إلى خليج غينيا.
   */
  const resultPoints = useMemo(
    () => properties
      .filter((p) => p.latitude && p.longitude)
      .map((p) => [Number(p.latitude), Number(p.longitude)] as [number, number])
      .filter(([la, ln]) => Number.isFinite(la) && Number.isFinite(ln) && (la !== 0 || ln !== 0)),
    [properties],
  );

  const mapCenter: [number, number] =
    Number.isFinite(latParam) && Number.isFinite(lngParam)
      ? [latParam, lngParam]
      : cityRealCoords ||
        (selectedCity && cityCoords(selectedCity.name_ar, selectedCity.name_en)) ||
        YEMEN_CENTER;

  // ── فلاتر الخريطة (بدون الترقيم/الترتيب) لتمريرها مع الـ bbox ──
  const mapFilters: Record<string, string> = {};
  Object.entries(filters).forEach(([k, v]) => {
    if (v && k !== "ordering") mapFilters[k] = v;
  });
  if (cityId) mapFilters.city = cityId;

  const where = selectedCity?.name_ar ?? country?.name_ar ?? "";
  const typeChips = [
    { key: "", label: "الكل", active: !filters.property_type },
    ...CHIPS.flatMap(({ slug, label }) => {
      const id = types.find((t) => t.slug === slug)?.id;
      return id ? [{ key: String(id), label, active: filters.property_type === String(id) }] : [];
    }),
  ];
  const map = <BrowseMap center={mapCenter} zoom={STREET_ZOOM} filters={mapFilters} listings={properties} shape={isWide ? "city" : "narrow"} controls={isWide} fit={resultPoints} gentle={!isWide} activeId={hovered} />;

  return (
    <div className="flex flex-1 flex-col">
      <Shell className="relative pb-7 pt-2">
        <BrowseBar
          value={query}
          onChange={setQuery}
          onSubmit={submitSearch}
          busy={thinking}
          placeholder="حي، نوع، أو جملة كاملة"
          chips={typeChips}
          onChip={(key) => handleFilterChange("property_type", key)}
          onOpenFilters={() => setShowFilters(true)}
          filterLabel="السعر والغرف"
          filterCount={activeFilterCount}
        />
      </Shell>

      <Sheet className="md:pt-7">
        <div className="grid gap-7 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <div className="mb-4.5 flex items-center justify-between gap-3">
              {/* `h1` الصفحة: العدد الحقيقي والمكان. */}
              <h1 className="text-h1 text-textPrimary">
                {loading && !properties.length ? "نبحث لك…" : `${countText(total, ["عقار واحد", "عقاران", "عقارات", "عقارًا"])}${where ? ` في ${where}` : ""}`}
              </h1>
              <button type="button" onClick={saveSearch} title="تصلك تنبيهات بكل عقار جديد يطابق هذا البحث"
                className="inline-flex min-h-tap shrink-0 items-center gap-1 text-body font-semibold text-primary hover:underline">
                <AppIcons.bookmark className="h-5 w-5" />احفظ البحث
              </button>
            </div>

            <FilterChips chips={activeChips} onReset={activeFilterCount > 1 ? resetFilters : undefined} />

            {!loading && properties.length === 0 ? (
              <Grid cols={2}>
                <Panel className="flex flex-col justify-center">
                  <h2 className="text-h2 text-textPrimary">لا عقار بهذه المواصفات بعد</h2>
                  <p className="mt-1.5 text-body text-textSecondary">احفظ البحث لتصلك أول مطابقة، أو وسّع الفلاتر.</p>
                  <div className="mt-5 flex flex-wrap gap-2.5">
                    <Button onClick={saveSearch}>احفظ البحث</Button>
                    {activeFilterCount > 0 && <Button variant="soft" onClick={resetFilters}>امسح الفلاتر</Button>}
                  </div>
                </Panel>
                <AddTile title={where ? `عندك عقار في ${where}؟` : "عندك عقار؟"} text="ضعه هنا فيراه كل من يبحث." cta="أضف عقارك" href="/properties/create" />
              </Grid>
            ) : (
              <Grid cols={2} className="gap-y-7.5">
                {loading
                  ? Array.from({ length: 6 }).map((_, i) => <PropertyCardSkeleton key={i} photo="list" />)
                  : properties.map((p) => (
                      <div key={p.id} onMouseEnter={() => setHovered(p.id)} onMouseLeave={() => setHovered(null)}>
                        <PropertyCard photo="list" property={p} favorited={favorites.has(p.id) || p.is_favorited} onToggleFavorite={toggleFavorite} />
                      </div>
                    ))}
                {!loading && properties.length % 2 === 1 && (
                  <AddTile title={where ? `عندك عقار في ${where}؟` : "عندك عقار؟"} text="ضعه هنا بين هذه العقارات." cta="أضف عقارك" href="/properties/create" />
                )}
              </Grid>
            )}

            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <Button variant="soft" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
                  <AppIcons.altArrowRight className="h-4 w-4" /> السابق
                </Button>
                <span className="text-body font-semibold text-textSecondary">{formatNumber(page)} من {formatNumber(totalPages)}</span>
                <Button variant="soft" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>
                  التالي <AppIcons.altArrowLeft className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>

          {/* لاصقة بجانب القائمة، وفوقها على الشاشات الضيّقة: «أين» قبل «بكم». */}
          <aside aria-label="العقارات على الخريطة" className="max-xl:order-first">
            <div className="relative h-95 overflow-hidden rounded-3xl xl:sticky xl:top-5 xl:h-map">{map}</div>
          </aside>
        </div>

        {/* إعلان واحد أسفل القائمة، ولا يظهر على قائمة فارغة أو أثناء التحميل
            (سياسة «شاشات بلا محتوى ناشر»). */}
        <AdSlot slot={AD_SLOTS.listBottom} hasContent={!loading && properties.length > 0} />
      </Sheet>

      <Dialog
        open={showFilters}
        onClose={() => setShowFilters(false)}
        title="السعر والغرف وبقية الفلاتر"
        className="max-w-2xl"
        footer={
          <>
            {activeFilterCount > 0 && <Button variant="ghost" onClick={resetFilters}>امسح الكل</Button>}
            <Button variant="secondary" loading={loading} onClick={() => setShowFilters(false)}>اعرض {formatNumber(total)} عقار</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="الترتيب"
          options={[
            { value: "-created_at", label: "الأحدث أولًا" },
            { value: "price", label: "الأقل سعرًا" },
            { value: "-price", label: "الأعلى سعرًا" },
            { value: "-views_count", label: "الأكثر مشاهدة" },
          ]}
          value={filters.ordering}
          onChange={(e) => handleFilterChange("ordering", e.target.value)}
        />
        <Select
          label="المدينة"
          options={cities.map((c) => ({ value: c.id, label: c.name_ar }))}
          value={cityId}
          onChange={(e) => {
            const id = e.target.value;
            const name = cities.find((c) => String(c.id) === id)?.name_ar ?? "";
            setCity(id, name);
          }}
          placeholder="الكل"
        />
        <Select
          label="نوع العقار"
          options={propertyTypeOpts}
          value={filters.property_type}
          onChange={(e) => handleFilterChange("property_type", e.target.value)}
          placeholder="الكل"
        />
        {/* يظهر فقط حين تُختار مدينة ولها أحياء مسجّلة. */}
        {cityId && hoods.length > 0 && (
          <Select
            label="الحيّ"
            options={hoods.map((h) => ({
              value: String(h.id),
              label: h.properties_count ? `${h.name} (${formatNumber(h.properties_count)})` : h.name,
            }))}
            value={filters.neighborhood_ref}
            onChange={(e) => handleFilterChange("neighborhood_ref", e.target.value)}
            placeholder="كل الأحياء"
          />
        )}
        <Select
          label="نوع العرض"
          options={OFFER_TYPE_OPTS}
          value={filters.offer_type}
          onChange={(e) => handleFilterChange("offer_type", e.target.value)}
          placeholder="الكل"
        />
        <Select
          label="التأثيث"
          options={[
            { value: "furnished", label: "مفروشة" },
            { value: "unfurnished", label: "غير مفروشة" },
            { value: "semi_furnished", label: "نصف مفروشة" },
          ]}
          value={filters.furnishing}
          onChange={(e) => handleFilterChange("furnishing", e.target.value)}
          placeholder="الكل"
        />
        <Input
          label="أقل سعر"
          type="number"
          placeholder="0"
          value={filters.price_min}
          onChange={(e) => handleFilterChange("price_min", e.target.value)}
        />
        <Input
          label="أعلى سعر"
          type="number"
          placeholder="غير محدد"
          value={filters.price_max}
          onChange={(e) => handleFilterChange("price_max", e.target.value)}
        />
        <Select
          label="عملة السعر"
          options={CURRENCIES.map((c) => ({ value: c.value, label: c.label }))}
          value={filters.price_currency}
          onChange={(e) => handleFilterChange("price_currency", e.target.value)}
        />
        <Input
          label="عدد الغرف (الحد الأدنى)"
          type="number"
          placeholder="أي عدد"
          value={filters.rooms_min}
          onChange={(e) => handleFilterChange("rooms_min", e.target.value)}
        />
          <div className="flex flex-wrap gap-2.5 sm:col-span-2">
            {([["has_parking", "موقف سيارة"], ["has_elevator", "مصعد"]] as const).map(([key, label]) => (
              <button key={key} type="button" aria-pressed={filters[key] === "true"}
                onClick={() => handleFilterChange(key, filters[key] === "true" ? "" : "true")}
                className="inline-flex min-h-12 items-center rounded-full bg-background px-5 text-body font-semibold text-textPrimary aria-pressed:bg-primary aria-pressed:text-onPrimary">
                {label}
              </button>
            ))}
          </div>
        </div>
      </Dialog>
    </div>
  );
}

export default function PropertiesPage() {
  return (
    <>
      {/* مسار التنقّل خارج حدود Suspense كي يُصيَّر خادمياً (useSearchParams يُؤجّل المحتوى) */}
      <JsonLd
        data={breadcrumbList([
          { name: "الرئيسية", path: "/" },
          { name: sectionLabel("properties"), path: "/properties" },
        ])}
      />
      <Suspense fallback={<Sheet className="mt-24"><p className="text-body text-textSecondary">نبحث لك…</p></Sheet>}>
        <PropertiesContent />
      </Suspense>
    </>
  );
}
