import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from 'maplibre-gl';
import { AppBrand } from './app_brand';
import { AppLightColors, type Brightness } from './app_colors';

// ─── ألوان الخريطة: كل عنصر على خريطة مسكني يأخذ لونه من هنا ─────────────────
export abstract class AppMapLightColors {
  static readonly land = '#E6EBDC';
  static readonly crop = '#EBF1E2';
  static readonly grass = '#E0EDD9';
  static readonly wood = '#CDE4C4';
  static readonly park = '#BEE0B3';
  static readonly stadium = '#B5DAA9';
  static readonly school = '#ECEBDF';
  static readonly sand = '#F1ECDD';
  static readonly water = AppBrand.sea;
  static readonly building = '#E2E8E6';
  static readonly buildingLine = '#D1DAD7';
  static readonly roof = '#F5F8F7';
  static readonly wall = '#CDD8D5';
  static readonly wallDeep = '#BCCAC6';
  static readonly shade = '#282214';
  static readonly roadCase = '#C2CFCB';
  static readonly road = '#FFFFFF';
  static readonly highwayCase = '#E99A22';
  static readonly highway = '#FBCF85';
  static readonly border = '#9DB3B0';
  static readonly label = AppLightColors.textSecondary;
  static readonly labelStrong = AppLightColors.primary;
  static readonly halo = 'rgba(255, 255, 255, 0.95)';
  static readonly poiHealth = '#D9484C';
  static readonly poiFood = '#D96A16';
  static readonly poiShop = '#1F6FB8';
  static readonly poiStay = '#7B62C4';
  static readonly poiSchool = '#94652F';
  static readonly poiPark = '#2C8F55';
}

export abstract class AppMapDarkColors {
  static readonly land = '#0B2426';
  static readonly crop = '#0E2A28';
  static readonly grass = '#0E2E2A';
  static readonly wood = '#0F342D';
  static readonly park = '#113B31';
  static readonly stadium = '#134036';
  static readonly school = '#14302F';
  static readonly sand = '#13302F';
  static readonly water = '#061A1C';
  static readonly building = '#143335';
  static readonly buildingLine = '#1E4547';
  static readonly roof = '#1C4548';
  static readonly wall = '#102E30';
  static readonly wallDeep = '#0B2325';
  static readonly shade = '#000000';
  static readonly roadCase = '#061819';
  static readonly road = '#2C5759';
  static readonly highwayCase = '#5E3D07';
  static readonly highway = '#D8922A';
  static readonly border = '#3A6B6D';
  static readonly label = '#A8C2C1';
  static readonly labelStrong = '#FFFFFF';
  static readonly halo = 'rgba(8, 28, 30, 0.95)';
  static readonly poiHealth = '#F0757A';
  static readonly poiFood = '#F59A55';
  static readonly poiShop = '#6FB2EA';
  static readonly poiStay = '#AF97EA';
  static readonly poiSchool = '#D0A269';
  static readonly poiPark = '#5FC08A';
}

type MapPalette = { [K in keyof Omit<typeof AppMapLightColors, 'prototype'>]: string };

/// مقاس يكبر مع التقريب: [تقريب، مقاس] متتالية
const grow = (...stops: number[]) => ['interpolate', ['exponential', 1.5], ['zoom'], ...stops] as unknown as ExpressionSpecification;
const NAME = ['coalesce', ['get', 'name:ar'], ['get', 'name']] as ExpressionSpecification;
const within = (field: string, list: string[]) => ['in', ['get', field], ['literal', list]] as ExpressionSpecification;

const HIGHWAY = ['motorway', 'trunk', 'primary'];
const MAIN = ['secondary', 'tertiary'];
const STREET = ['minor', 'service', 'busway'];

/// المعالم: كل نوع بأصنافه في بيانات الخريطة وأيقونته ولونه
const POI = {
  health: ['hospital', 'doctors', 'pharmacy', 'clinic', 'dentist'],
  food: ['restaurant', 'cafe', 'fast_food', 'bakery'],
  shop: ['shop', 'grocery', 'clothing_store', 'supermarket', 'fuel'],
  stay: ['lodging'],
  school: ['school', 'college', 'library'],
  park: ['park', 'stadium', 'pitch', 'swimming_pool'],
  place: ['place_of_worship', 'town_hall', 'bank', 'museum', 'attraction', 'castle'],
} as const;
type PoiKind = keyof typeof POI;
const POI_KINDS = Object.keys(POI) as PoiKind[];

/// رسوم Lucide (رخصة ISC) بمقاس 24
const POI_ICON: Record<PoiKind, string> = {
  health: '<path d="M4 9a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h4a1 1 0 0 1 1 1v4a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2v-4a1 1 0 0 1 1-1h4a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2h-4a1 1 0 0 1-1-1V4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4a1 1 0 0 1-1 1z" />',
  food: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" /> <path d="M7 2v20" /> <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />',
  shop: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /> <path d="M3 6h18" /> <path d="M16 10a4 4 0 0 1-8 0" />',
  stay: '<path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8" /> <path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4" /> <path d="M12 4v6" /> <path d="M2 18h20" />',
  school: '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" /> <path d="M22 10v6" /> <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />',
  park: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" /> <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" /> <path d="M4 22h16" /> <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" /> <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" /> <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />',
  place: '<line x1="3" x2="21" y1="22" y2="22" /> <line x1="6" x2="6" y1="18" y2="11" /> <line x1="10" x2="10" y1="18" y2="11" /> <line x1="14" x2="14" y1="18" y2="11" /> <line x1="18" x2="18" y1="18" y2="11" /> <polygon points="12 2 20 7 4 7" />',
};

export abstract class AppMapStyle {
  static palette(brightness: Brightness): MapPalette {
    return brightness === 'dark' ? AppMapDarkColors : AppMapLightColors;
  }

  private static poiColors(c: MapPalette): Record<PoiKind, string> {
    return { health: c.poiHealth, food: c.poiFood, shop: c.poiShop, stay: c.poiStay, school: c.poiSchool, park: c.poiPark, place: c.label };
  }

  /// صور أيقونات المعالم: قرص بلون نوعه ورسمه الأبيض. تُسجَّل في الخريطة باسم `poi-<النوع>`.
  static poiImages(brightness: Brightness): { id: string; src: string }[] {
    const c = AppMapStyle.palette(brightness);
    const poi = AppMapStyle.poiColors(c);
    const svg = (k: PoiKind) => `<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 22 22"><circle cx="11" cy="11" r="10" fill="${poi[k]}" stroke="${brightness === 'dark' ? AppBrand.navyDeep : AppLightColors.surface}" stroke-width="1.4"/><g transform="translate(5.2 5.2) scale(.483)" fill="none" stroke="${AppLightColors.surface}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${POI_ICON[k]}</g></svg>`;
    return POI_KINDS.map((k) => ({ id: `poi-${k}`, src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg(k))}` }));
  }

  /// ثيم الخريطة كاملًا. `tiles` عنوان مصدر OpenMapTiles، و`font` خطّ الموقع نفسه.
  static of(brightness: Brightness, tiles: string, font: string): StyleSpecification {
    const c = AppMapStyle.palette(brightness);
    const poi = AppMapStyle.poiColors(c);
    const base = { source: 'map' } as const;

    const fill = (id: string, layer: string, color: string, filter?: ExpressionSpecification): LayerSpecification =>
      ({ id, type: 'fill', ...base, 'source-layer': layer, ...(filter ? { filter } : {}), paint: { 'fill-color': color, 'fill-antialias': true } });

    const road = (id: string, classes: string[], color: string, width: ExpressionSpecification, minzoom: number): LayerSpecification =>
      ({
        id, type: 'line', ...base, 'source-layer': 'transportation', minzoom, filter: within('class', classes),
        layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': width },
      });

    const label = (id: string, layer: string, opts: {
      filter?: ExpressionSpecification; size: ExpressionSpecification | number; color: ExpressionSpecification | string; minzoom?: number; maxzoom?: number;
      line?: boolean; rank?: string;
    }): LayerSpecification => ({
      id, type: 'symbol', ...base, 'source-layer': layer,
      ...(opts.filter ? { filter: opts.filter } : {}), ...(opts.minzoom ? { minzoom: opts.minzoom } : {}), ...(opts.maxzoom ? { maxzoom: opts.maxzoom } : {}),
      layout: {
        'text-field': NAME, 'text-font': [font], 'text-size': opts.size, 'text-max-width': 8, 'text-padding': 6,
        ...(opts.rank ? { 'symbol-sort-key': ['get', opts.rank] } : {}),
        ...(opts.line ? { 'symbol-placement': 'line', 'symbol-spacing': 320, 'text-max-angle': 30 } : {}),
      },
      paint: { 'text-color': opts.color, 'text-halo-color': c.halo, 'text-halo-width': 1.8 },
    } as LayerSpecification);

    const byPoi = (value: (k: PoiKind) => string) =>
      ['match', ['get', 'class'], ...POI_KINDS.flatMap((k) => [[...POI[k]], value(k)]), value('place')] as unknown as ExpressionSpecification;
    const poiFilter = ['all', within('class', POI_KINDS.flatMap((k) => [...POI[k]])), ['has', 'name'], ['<=', ['get', 'rank'], 40]] as unknown as ExpressionSpecification;

    // البيوت بارزة نحو أعلى اليسار: ظلّ، ثم جدار من طبقات متلاصقة، ثم سطح.
    // `fill-extrusion` يميل بالجدران عن مركز الشاشة ويقطّع حوافّها، فلا يُستعمل.
    const lift = (dx: number, dy: number) =>
      ['interpolate', ['linear'], ['zoom'], 15.4, ['literal', [0, 0]], 17.4, ['literal', [dx * 14, dy * 14]]] as unknown as ExpressionSpecification;
    const house = (id: string, color: string, at: ExpressionSpecification, paint: object = {}): LayerSpecification =>
      ({ id, type: 'fill', ...base, 'source-layer': 'building', minzoom: 15.8, paint: { 'fill-color': color, 'fill-translate': at, ...paint } } as LayerSpecification);
    const raised = [
      house('building-shade', c.shade, lift(0.5, 0.25), { 'fill-opacity': 0.09 }),
      ...Array.from({ length: 10 }, (_, i) => house(`building-wall-${i}`, i < 2 ? c.wallDeep : c.wall, lift(-0.035 * i, -0.1 * i))),
      house('building-roof', c.roof, lift(-0.35, -1), { 'fill-outline-color': c.buildingLine }),
    ];

    return {
      version: 8,
      sources: { map: { type: 'vector', url: tiles } },
      layers: [
        { id: 'land', type: 'background', paint: { 'background-color': c.land } },
        fill('sand', 'landcover', c.sand, ['==', ['get', 'class'], 'sand']),
        fill('crop', 'landcover', c.crop, ['==', ['get', 'class'], 'farmland']),
        fill('grass', 'landcover', c.grass, ['==', ['get', 'class'], 'grass']),
        fill('wood', 'landcover', c.wood, ['==', ['get', 'class'], 'wood']),
        fill('school', 'landuse', c.school, within('class', ['school', 'university', 'college', 'hospital'])),
        fill('stadium', 'landuse', c.stadium, within('class', ['stadium', 'pitch', 'playground'])),
        fill('park', 'park', c.park),
        fill('water', 'water', c.water),
        { id: 'waterway', type: 'line', ...base, 'source-layer': 'waterway', paint: { 'line-color': c.water, 'line-width': grow(10, 0.6, 16, 5) } },
        { id: 'building', type: 'fill', ...base, 'source-layer': 'building', minzoom: 13.5, maxzoom: 15.8, paint: { 'fill-color': c.building, 'fill-outline-color': c.buildingLine } },

        road('street-case', STREET, c.roadCase, grow(12.5, 1.2, 14, 3.1, 15, 5.1, 16, 8.5, 17, 14.5, 18, 28), 12.5),
        road('main-case', MAIN, c.roadCase, grow(9, 1.4, 12, 3, 14, 5.2, 15, 8.1, 16, 13, 17, 20.5, 18, 38), 9),
        road('street', STREET, c.road, grow(12.5, 0.6, 14, 1.6, 15, 3.6, 16, 7, 17, 13, 18, 26), 12.5),
        road('main', MAIN, c.road, grow(9, 0.6, 12, 2, 14, 3.7, 15, 6.6, 16, 11.5, 17, 19, 18, 36), 9),
        road('highway-case', HIGHWAY, c.highwayCase, grow(5, 1, 9, 2.6, 12, 4.8, 14, 8, 15, 11.6, 16, 19, 17, 28, 18, 46), 5),
        road('highway', HIGHWAY, c.highway, grow(5, 0.6, 9, 1.6, 12, 3.2, 14, 6, 15, 9.6, 16, 17, 17, 26, 18, 43), 5),

        ...raised,
        { id: 'border', type: 'line', ...base, 'source-layer': 'boundary', filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]], paint: { 'line-color': c.border, 'line-width': grow(3, 0.8, 10, 2) } } as LayerSpecification,

        label('street-name', 'transportation_name', { filter: within('class', [...HIGHWAY, ...MAIN, 'minor']), size: 11.5, color: c.label, minzoom: 13.8, line: true }),
        {
          id: 'poi', type: 'symbol', ...base, 'source-layer': 'poi', minzoom: 14.6, filter: poiFilter,
          layout: {
            'icon-image': byPoi((k) => `poi-${k}`), 'icon-size': grow(14.6, 0.9, 16, 1.1), 'symbol-sort-key': ['get', 'rank'],
            'text-field': NAME, 'text-font': [font], 'text-size': 11, 'text-offset': [0, 1.15], 'text-anchor': 'top', 'text-max-width': 12, 'text-padding': 5,
          },
          paint: { 'text-color': byPoi((k) => poi[k]), 'text-halo-color': c.halo, 'text-halo-width': 1.6 },
        } as LayerSpecification,
        label('hood', 'place', { filter: within('class', ['suburb', 'quarter', 'neighbourhood', 'hamlet', 'isolated_dwelling']), size: grow(11, 11, 14, 14.5), color: c.labelStrong, minzoom: 12.5, rank: 'rank' }),
        label('town', 'place', { filter: within('class', ['town', 'village']), size: grow(8, 11, 14, 15), color: c.labelStrong, minzoom: 8, maxzoom: 15, rank: 'rank' }),
        label('city', 'place', { filter: ['==', ['get', 'class'], 'city'], size: grow(4, 11, 12, 20), color: c.labelStrong, maxzoom: 14, rank: 'rank' }),
        label('country', 'place', { filter: ['==', ['get', 'class'], 'country'], size: grow(2, 11, 6, 18), color: c.label, maxzoom: 7, rank: 'rank' }),
      ],
    };
  }
}
