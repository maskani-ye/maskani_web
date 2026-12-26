"use client";
// ─────────────────────────────────────────────────────────────────────────
//  الخريطة الحيّة — خريطة واحدة لكل الشاشات: التصفّح، والرئيسية، وموقع العقار،
//  واختيار الموقع عند النشر. ثيمها من `lib/core/themes/app_map_style.ts`.
//
//  ⚠️ تحتاج `window`، فتُستورَد عبر `components/map/index.tsx` وحده (ssr: false).
//  ومصدر البلاط متغيّر بيئة: تبديل المزوّد لا يمسّ سطراً واحداً هنا.
// ─────────────────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AttributionControl, LngLatBounds, Map as GlMap, Marker, NavigationControl, setWorkerUrl, type GeoJSONSource, type PaddingOptions,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { AppMapStyle } from "@/lib/core/themes/app_map_style";
import { AppBrand } from "@/lib/core/themes/app_brand";
import { AppLightColors } from "@/lib/core/themes/app_colors";
import { formatPriceShort, propertyTypeName } from "@/lib/utils";
import { DEFAULT_ZOOM, type MapPoint } from "./constants";

// المكتبة تبحث عن عاملها بجانب ملفّها، والمجمِّع ينقل ملفّها وحده: بلا هذا السطر لا يُرسَم بلاط.
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

const TILES = process.env.NEXT_PUBLIC_MAP_TILES_URL || "https://tiles.openfreemap.org/planet";
const ATTRIBUTION = "© مساهمو OpenStreetMap، OpenFreeMap";

export interface LiveMapProps {
  /** [خط العرض، خط الطول] */
  center: [number, number];
  zoom?: number;
  /** عقارات تُرسم بأسعارها */
  points?: MapPoint[];
  /** تُلائم الخريطة نفسها على هذه النقاط مرّةً لكل مجموعة */
  fit?: [number, number][];
  /** أقرب ما تبلغه الملاءمة، بتقريب الصفحات */
  fitZoom?: number;
  /** دبّوس مسكني الذهبي: موقع عقار واحد أو الموقع المختار */
  pin?: [number, number] | null;
  /** دائرة تقريبية حول الدبّوس بالمتر — حين لا يُكشف الموقع الدقيق */
  radius?: number;
  onPick?: (lat: number, lng: number) => void;
  /** مركز الخريطة بعد أن يحرّكها الزائر بنفسه، لا بعد حركة من الصفحة */
  onSettle?: (lat: number, lng: number) => void;
  /** يُستدعى بعد توقّف الحركة: غرب، جنوب، شرق، شمال */
  onBounds?: (bbox: string) => void;
  /** النقر على دبّوس السعر؛ الافتراضي يفتح صفحة العقار */
  onSelect?: (id: number) => void;
  activeId?: number | null;
  /** مساحة تشغلها لوحة فوق الخريطة، فتقع النقاط خارجها */
  padding?: Partial<PaddingOptions>;
  /** لا تحبس تمرير الصفحة: التقريب بإصبعين أو Ctrl */
  gentle?: boolean;
  controls?: boolean;
  dark?: boolean;
  className?: string;
}

const PIN = `<svg width="44" height="55" viewBox="0 0 56 70" aria-hidden="true"><path d="M28 2C13.6 2 2 13.4 2 27.600 2 46 28 68 28 68s26-22 26-40.400C54 13.400 42.400 2 28 2Z" fill="${AppBrand.gold}"/><path d="M18 38V27a10 10 0 0 1 20 0v11Z" fill="${AppBrand.navy}"/></svg>`;

const CHAT = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 22a10 10 0 1 0-8.900-5.430c.24.480.32 1.030.18 1.550l-.6 2.230a1.300 1.300 0 0 0 1.590 1.590l2.230-.6c.520-.14 1.070-.06 1.550.18A9.960 9.960 0 0 0 12 22Z" stroke="currentColor" stroke-width="1.500"/><circle cx="8" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="16" cy="12" r="1" fill="currentColor"/></svg>`;

/** نصّ الدبّوس: السعر، وإلا نوع العقار وعرضه. */
const pinLabel = (p: MapPoint) =>
  formatPriceShort(p.price) ?? `${propertyTypeName(p.property_type).split(" أو ")[0]} ${p.offer_type === "sale" ? "للبيع" : "للإيجار"}`;

function circle([lat, lng]: [number, number], metres: number) {
  const ring = Array.from({ length: 65 }, (_, i) => {
    const a = (i / 64) * 2 * Math.PI;
    return [lng + (metres * Math.cos(a)) / (111320 * Math.cos((lat * Math.PI) / 180)), lat + (metres * Math.sin(a)) / 110540];
  });
  return { type: "Feature" as const, properties: {}, geometry: { type: "Polygon" as const, coordinates: [ring] } };
}

export default function LiveMap(props: LiveMapProps) {
  const { center, zoom = DEFAULT_ZOOM, points, fit, fitZoom = 15.5, pin, radius, activeId, padding, gentle, controls = true, dark, className } = props;
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<GlMap | null>(null);
  const callbacks = useRef(props);
  callbacks.current = props;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const router = useRouter();

  // ① الإنشاء مرّة واحدة
  useEffect(() => {
    if (!box.current) return;
    let map: GlMap;
    try {
      const font = getComputedStyle(document.body).fontFamily.split(",")[0].replace(/["']/g, "").trim();
      map = new GlMap({
        container: box.current,
        style: AppMapStyle.of(dark ? "dark" : "light", TILES, font),
        center: [center[1], center[0]],
        zoom: zoom - 1,
        minZoom: 3,
        maxZoom: 18.5,
        dragRotate: false,
        pitchWithRotate: false,
        cooperativeGestures: !!gentle,
        attributionControl: false,
        locale: {
          "CooperativeGesturesHandler.WindowsHelpText": "اضغط Ctrl مع التمرير لتقريب الخريطة",
          "CooperativeGesturesHandler.MacHelpText": "اضغط ⌘ مع التمرير لتقريب الخريطة",
          "CooperativeGesturesHandler.MobileHelpText": "حرّك الخريطة بإصبعين",
          "NavigationControl.ZoomIn": "تقريب",
          "NavigationControl.ZoomOut": "إبعاد",
        },
      });
    } catch {
      setFailed(true); // متصفّح بلا WebGL
      return;
    }
    mapRef.current = map;
    AppMapStyle.poiImages(dark ? "dark" : "light").forEach(({ id, src }) => {
      const img = new Image(44, 44);
      img.onload = () => { if (mapRef.current === map && !map.hasImage(id)) map.addImage(id, img, { pixelRatio: 2 }); };
      img.src = src;
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(new AttributionControl({ compact: true, customAttribution: ATTRIBUTION }), "bottom-left");
    map.once("load", () => map.getContainer().querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show"));
    if (controls) map.addControl(new NavigationControl({ showCompass: false }), "bottom-left");

    const emit = () => {
      const b = map.getBounds();
      callbacks.current.onBounds?.([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()].map((n) => n.toFixed(6)).join(","));
    };
    let timer: ReturnType<typeof setTimeout>;
    map.on("moveend", () => { clearTimeout(timer); timer = setTimeout(emit, 350); });
    let byHand = false;
    map.on("movestart", (e) => { if ((e as { originalEvent?: unknown }).originalEvent) byHand = true; });
    map.on("moveend", () => {
      if (!byHand || map.isMoving()) return;
      byHand = false;
      const c = map.getCenter();
      callbacks.current.onSettle?.(c.lat, c.lng);
    });
    map.on("click", (e) => callbacks.current.onPick?.(e.lngLat.lat, e.lngLat.lng));
    map.on("style.load", () => { setReady(true); emit(); });

    return () => { clearTimeout(timer); map.remove(); mapRef.current = null; setReady(false); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dark, gentle, controls]);

  // ② الموضع: ملاءمة النتائج أوّلاً، وإلا مركز المدينة
  const pad = { top: 72, bottom: 48, left: 56, right: 56, ...padding };
  const fitKey = (fit ?? []).map((p) => p.join()).join("|");
  const centerKey = `${center.join()}/${zoom}`;
  const padKey = JSON.stringify(pad);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (fit?.length) {
      const b = new LngLatBounds();
      fit.forEach(([la, ln]) => b.extend([ln, la]));
      map.fitBounds(b, { padding: pad, maxZoom: fitZoom - 1, duration: 0 });
    } else {
      map.jumpTo({ center: [center[1], center[0]], zoom: zoom - 1, padding: { top: 0, bottom: 0, left: 0, right: 0, ...padding } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, centerKey, padKey, ready]);

  // ③ دبابيس الأسعار — تُجمَّع حين تبتعد الخريطة، وتظهر بأسعارها حين تقترب
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !points) return;
    const markers = new Map<number, Marker>();
    const byId = new Map(points.map((p) => [p.id, p]));
    const data = {
      type: "FeatureCollection" as const,
      features: points.map((p) => ({ type: "Feature" as const, properties: { id: p.id }, geometry: { type: "Point" as const, coordinates: [p.longitude, p.latitude] } })),
    };
    map.addSource("points", { type: "geojson", data, cluster: true, clusterRadius: 44, clusterMaxZoom: 10 });
    map.addLayer({ id: "points-hidden", type: "circle", source: "points", filter: ["!", ["has", "point_count"]], paint: { "circle-opacity": 0, "circle-radius": 1 } });
    map.addLayer({ id: "clusters", type: "circle", source: "points", filter: ["has", "point_count"], paint: { "circle-color": AppBrand.navy, "circle-radius": ["step", ["get", "point_count"], 20, 20, 25, 100, 31], "circle-stroke-width": 3, "circle-stroke-color": AppLightColors.surface } });
    const font = (map.getStyle().layers.find((l) => l.type === "symbol")?.layout as { "text-font"?: string[] } | undefined)?.["text-font"];
    map.addLayer({ id: "cluster-count", type: "symbol", source: "points", filter: ["has", "point_count"], layout: { "text-field": ["get", "point_count_abbreviated"], "text-size": 14, "text-allow-overlap": true, ...(font ? { "text-font": font } : {}) }, paint: { "text-color": AppLightColors.surface } });

    const draw = () => {
      if (!map.getSource("points")) return;
      const seen = new Set<number>();
      for (const f of map.querySourceFeatures("points", { filter: ["!", ["has", "point_count"]] })) {
        const p = byId.get(Number(f.properties.id));
        if (!p || seen.has(p.id)) continue;
        seen.add(p.id);
        if (markers.has(p.id)) continue;
        const el = document.createElement("button");
        el.type = "button";
        el.className = "map-price";
        el.dataset.id = String(p.id);
        el.textContent = pinLabel(p);
        if (p.on) el.dataset.on = "";
        if (p.unread !== undefined) {
          el.dataset.chat = "";
          el.insertAdjacentHTML("beforeend", `<span${p.unread ? " data-unread" : ""}>${p.unread || CHAT}</span>`);
        }
        el.setAttribute("aria-label", `${propertyTypeName(p.property_type)}، ${pinLabel(p)}${p.unread ? `، ${p.unread} رسائل لم تُقرأ` : ""}`);
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          if (callbacks.current.onSelect) callbacks.current.onSelect(p.id);
          else router.push(`/properties/${p.id}`);
        });
        markers.set(p.id, new Marker({ element: el, anchor: "bottom", offset: [0, -7] }).setLngLat([p.longitude, p.latitude]).addTo(map));
      }
      markers.forEach((m, id) => { if (!seen.has(id)) { m.remove(); markers.delete(id); } });
      markActive(map, callbacks.current.activeId);
    };
    const open = (e: { point: { x: number; y: number } }) => {
      const f = map.queryRenderedFeatures([e.point.x, e.point.y], { layers: ["clusters"] })[0];
      if (!f || f.geometry.type !== "Point") return;
      const at = f.geometry.coordinates as [number, number];
      (map.getSource("points") as GeoJSONSource).getClusterExpansionZoom(f.properties.cluster_id).then((z) => map.easeTo({ center: at, zoom: z + 0.3 }));
    };
    const hand = () => { map.getCanvas().style.cursor = "pointer"; };
    const plain = () => { map.getCanvas().style.cursor = ""; };
    map.on("render", draw);
    map.on("click", "clusters", open);
    map.on("mouseenter", "clusters", hand);
    map.on("mouseleave", "clusters", plain);

    return () => {
      map.off("render", draw); map.off("click", "clusters", open); map.off("mouseenter", "clusters", hand); map.off("mouseleave", "clusters", plain);
      markers.forEach((m) => m.remove());
      if (mapRef.current !== map || !map.style) return;
      ["cluster-count", "clusters", "points-hidden"].forEach((id) => map.getLayer(id) && map.removeLayer(id));
      if (map.getSource("points")) map.removeSource("points");
    };
  }, [points, ready, router]);

  useEffect(() => { if (mapRef.current) markActive(mapRef.current, activeId); }, [activeId]);

  // ④ الدبّوس الذهبي ودائرته التقريبية
  const pinKey = pin?.join() ?? "";
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !pin) return;
    const el = document.createElement("div");
    el.innerHTML = PIN;
    const marker = new Marker({ element: el, anchor: "bottom" }).setLngLat([pin[1], pin[0]]).addTo(map);
    if (radius) {
      map.addSource("near", { type: "geojson", data: circle(pin, radius) });
      map.addLayer({ id: "near", type: "fill", source: "near", paint: { "fill-color": AppBrand.gold, "fill-opacity": 0.16 } });
      map.addLayer({ id: "near-line", type: "line", source: "near", paint: { "line-color": AppBrand.goldDeep, "line-width": 1.5, "line-dasharray": [3, 2] } });
    }
    return () => {
      marker.remove();
      if (mapRef.current !== map || !map.style) return;
      ["near-line", "near"].forEach((id) => map.getLayer(id) && map.removeLayer(id));
      if (map.getSource("near")) map.removeSource("near");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinKey, radius, ready]);

  return (
    <div className={className ?? "relative h-full w-full"}>
      <div ref={box} dir="ltr" className={`live-map h-full w-full ${dark ? "bg-primaryDark" : "bg-mapLand"}`} />
      {failed && (
        <p className="absolute inset-0 grid place-items-center px-6 text-center text-body text-textSecondary">
          متصفّحك لا يعرض الخريطة. القائمة تحمل العقارات نفسها.
        </p>
      )}
    </div>
  );
}

function markActive(map: GlMap, id?: number | null) {
  map.getContainer().querySelectorAll<HTMLElement>(".map-price").forEach((el) => {
    el.toggleAttribute("data-active", el.dataset.id === String(id ?? ""));
  });
}
