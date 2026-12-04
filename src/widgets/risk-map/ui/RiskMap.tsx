import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BASEMAP_LIST,
  buildRiskZonesGeoJSON,
  DEFAULT_BASEMAP_ID,
  ENSENADA_DEFAULT_CENTER,
  ENSENADA_DEFAULT_ZOOM,
  MAP_BASEMAPS,
  toLngLatTuple,
  ZONE_FOCUS_ZOOM,
  type BasemapId,
} from '../lib/mapAdapter';
import {
  AttributionControl,
  GeolocateControl,
  Map as MapLibreMap,
  NavigationControl,
  setWorkerUrl,
  type GeoJSONSourceSpecification,
  type MapLayerMouseEvent,
} from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { isMappableRiskZone, type RiskZone } from '@/entities/risk-zone';

interface RiskMapProps {
  readonly zones: readonly RiskZone[];
}

const SOURCE_ID = 'risk-zones';
const HALO_LAYER_ID = 'risk-zones-halo';
const POINTS_LAYER_ID = 'risk-zones-points';
const SELECTED_LAYER_ID = 'risk-zones-selected';

const RISK_LEVEL_LABELS: Record<string, string> = {
  high: 'Riesgo alto',
  moderate: 'Riesgo moderado',
  low: 'Riesgo bajo',
  alto: 'Riesgo alto',
  moderado: 'Riesgo moderado',
  bajo: 'Riesgo bajo',
};

function formatRiskLevel(level: RiskZone['riskLevel']): string {
  const key = String(level).toLowerCase();
  return RISK_LEVEL_LABELS[key] ?? 'Zona de riesgo';
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function mountRiskLayers(
  map: MapLibreMap,
  geojsonData: GeoJSONSourceSpecification['data'],
  activeZoneId: string | null,
) {
  if (!map.getSource(SOURCE_ID)) {
    map.addSource(SOURCE_ID, {
      type: 'geojson',
      data: geojsonData,
    });
  }

  if (!map.getLayer(HALO_LAYER_ID)) {
    map.addLayer({
      id: HALO_LAYER_ID,
      type: 'circle',
      source: SOURCE_ID,
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 10, 15, 22],
        'circle-color': '#f0b429',
        'circle-opacity': 0.2,
      },
    });
  }

  if (!map.getLayer(POINTS_LAYER_ID)) {
    map.addLayer({
      id: POINTS_LAYER_ID,
      type: 'circle',
      source: SOURCE_ID,
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 5.5, 15, 9],
        'circle-color': '#f0b429',
        'circle-stroke-width': 2,
        'circle-stroke-color': '#0f172a',
      },
    });
  }

  if (!map.getLayer(SELECTED_LAYER_ID)) {
    map.addLayer({
      id: SELECTED_LAYER_ID,
      type: 'circle',
      source: SOURCE_ID,
      filter: ['==', ['get', 'id'], activeZoneId ?? ''],
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 12, 15, 18],
        'circle-color': '#ef4444',
        'circle-opacity': 0.25,
        'circle-stroke-width': 2.5,
        'circle-stroke-color': '#ef4444',
      },
    });
  }
}

export function RiskMap({ zones }: RiskMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const selectedZoneIdRef = useRef<string | null>(null);

  const [isMapReady, setIsMapReady] = useState(false);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [activeBasemap, setActiveBasemap] = useState<BasemapId>(DEFAULT_BASEMAP_ID);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileListOpen, setIsMobileListOpen] = useState(false);

  selectedZoneIdRef.current = selectedZoneId;

  const sortedZones = useMemo(
    () => [...zones].sort((a, b) => a.name.localeCompare(b.name, 'es-MX')),
    [zones],
  );

  const filteredZones = useMemo(() => {
    const query = normalizeText(searchQuery);
    if (!query) return sortedZones;
    return sortedZones.filter((zone) =>
      normalizeText(zone.name).includes(query),
    );
  }, [sortedZones, searchQuery]);

  const selectedZone = useMemo(
    () => zones.find((zone) => zone.id === selectedZoneId) ?? null,
    [zones, selectedZoneId],
  );

  const mappableCount = useMemo(
    () => zones.filter(isMappableRiskZone).length,
    [zones],
  );

  // Leer deep link inicial (?colonia=<id>)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const coloniaParam = params.get('colonia');
    if (!coloniaParam) return;

    const match = zones.find((zone) => zone.id === coloniaParam);
    if (match) {
      setSelectedZoneId(match.id);
    }
  }, [zones]);

  // Inicializar instancia de MapLibre GL JS
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    setWorkerUrl(maplibreWorkerUrl);

    const geojsonData = buildRiskZonesGeoJSON(
      zones,
    ) as unknown as GeoJSONSourceSpecification['data'];

    const map = new MapLibreMap({
      container: mapContainerRef.current,
      style: MAP_BASEMAPS[DEFAULT_BASEMAP_ID].styleUrl,
      center: ENSENADA_DEFAULT_CENTER,
      zoom: ENSENADA_DEFAULT_ZOOM,
      attributionControl: false,
    });

    map.addControl(new AttributionControl({ compact: true }), 'bottom-right');
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(
      new GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: false,
      }),
      'top-right',
    );

    const handleStyleLoad = () => {
      mountRiskLayers(map, geojsonData, selectedZoneIdRef.current);
      setIsMapReady(true);
    };

    map.on('style.load', handleStyleLoad);

    map.on('click', POINTS_LAYER_ID, (event: MapLayerMouseEvent) => {
      const featureId = event.features?.[0]?.properties?.id;
      if (typeof featureId === 'string') {
        setSelectedZoneId(featureId);
        setIsMobileListOpen(false);
      }
    });

    map.on('mouseenter', POINTS_LAYER_ID, () => {
      map.getCanvas().style.cursor = 'pointer';
    });

    map.on('mouseleave', POINTS_LAYER_ID, () => {
      map.getCanvas().style.cursor = '';
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      setIsMapReady(false);
    };
  }, [zones]);

  // Sincronizar capa resaltada, cámara y URL cuando cambia la selección
  useEffect(() => {
    const url = new URL(window.location.href);
    if (selectedZoneId) {
      url.searchParams.set('colonia', selectedZoneId);
    } else {
      url.searchParams.delete('colonia');
    }
    window.history.replaceState({}, '', url.toString());

    const map = mapRef.current;
    if (!map || !isMapReady) return;

    if (map.getLayer(SELECTED_LAYER_ID)) {
      map.setFilter(SELECTED_LAYER_ID, ['==', ['get', 'id'], selectedZoneId ?? '']);
    }

    if (selectedZone && isMappableRiskZone(selectedZone)) {
      map.flyTo({
        center: toLngLatTuple(selectedZone.coordinates),
        zoom: ZONE_FOCUS_ZOOM,
        duration: 850,
        essential: true,
      });
    }
  }, [selectedZoneId, selectedZone, isMapReady]);

  const handleSelectZone = (zone: RiskZone) => {
    setSelectedZoneId(zone.id);
    setIsMobileListOpen(false);
  };

  const handleBasemapChange = (nextId: BasemapId) => {
    if (nextId === activeBasemap) return;
    setActiveBasemap(nextId);
    mapRef.current?.setStyle(MAP_BASEMAPS[nextId].styleUrl);
  };

  const handleResetView = () => {
    setSelectedZoneId(null);
    mapRef.current?.flyTo({
      center: ENSENADA_DEFAULT_CENTER,
      zoom: ENSENADA_DEFAULT_ZOOM,
      duration: 750,
      essential: true,
    });
  };

  return (
    <div className="relative flex h-full w-full overflow-hidden bg-surface-deep">
      {/* Panel lateral (escritorio fijo / móvil desplegable) */}
      <aside
        aria-label="Buscador de colonias"
        className={`absolute inset-y-0 left-0 z-20 flex w-full max-w-xs flex-col border-r border-slate-800 bg-surface-deep/95 backdrop-blur-md transition-transform duration-200 lg:static lg:z-10 lg:w-80 lg:max-w-none lg:translate-x-0 ${
          isMobileListOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="border-b border-slate-800 p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-base font-bold text-slate-100">
                Colonias en riesgo
              </h1>
              <p className="text-xs text-slate-400">
                {mappableCount} georreferenciadas · {zones.length} en total
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsMobileListOpen(false)}
              aria-label="Cerrar listado de colonias"
              className="rounded-lg border border-slate-700 bg-surface-card p-1.5 text-slate-300 hover:text-slate-100 lg:hidden"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="relative mt-3">
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Buscar colonia..."
              aria-label="Filtrar colonias por nombre"
              className="w-full rounded-lg border border-slate-700 bg-surface-card px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:border-risk-moderate focus:outline-none focus:ring-1 focus:ring-risk-moderate"
            />
          </div>
        </div>

        <ul role="list" className="flex-1 divide-y divide-slate-800/70 overflow-y-auto p-2">
          {filteredZones.length === 0 ? (
            <li className="px-3 py-6 text-center text-xs text-slate-400">
              No se encontraron colonias con ese nombre.
            </li>
          ) : (
            filteredZones.map((zone) => {
              const mappable = isMappableRiskZone(zone);
              const isSelected = zone.id === selectedZoneId;

              return (
                <li key={zone.id} className="py-0.5">
                  <button
                    type="button"
                    onClick={() => handleSelectZone(zone)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-risk-moderate/15 text-risk-moderate ring-1 ring-risk-moderate/40'
                        : 'text-slate-200 hover:bg-surface-card/80'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="block truncate text-sm font-semibold">
                        {zone.name}
                      </span>
                      {!mappable ? (
                        <span className="block text-[11px] text-slate-400">
                          Ubicación pendiente
                        </span>
                      ) : zone.needsReview ? (
                        <span className="block text-[11px] text-slate-400">
                          Ubicación aproximada
                        </span>
                      ) : null}
                    </div>

                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        !mappable
                          ? 'bg-slate-600'
                          : isSelected
                            ? 'bg-risk-high'
                            : 'bg-risk-moderate'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </aside>

      {/* Contenedor del mapa WebGL */}
      <div className="relative flex-1">
        <div
          ref={mapContainerRef}
          className="h-full w-full"
          aria-label="Mapa interactivo de zonas de riesgo por lluvias en Ensenada"
        />

        {/* Botones flotantes superiores izquierdos */}
        <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-wrap items-center gap-2 pr-12">
          <button
            type="button"
            onClick={() => setIsMobileListOpen(true)}
            className="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-surface-deep/90 px-3 py-2 text-xs font-semibold text-slate-100 shadow-md backdrop-blur-md transition-colors hover:border-risk-moderate/60 lg:hidden"
          >
            <svg className="h-4 w-4 text-risk-moderate" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h10" />
            </svg>
            <span>Colonias ({zones.length})</span>
          </button>

          <div
            role="group"
            aria-label="Tipo de mapa base"
            className="pointer-events-auto inline-flex rounded-lg border border-slate-700 bg-surface-deep/90 p-0.5 shadow-md backdrop-blur-md"
          >
            {BASEMAP_LIST.map((basemap) => {
              const isActive = basemap.id === activeBasemap;
              return (
                <button
                  key={basemap.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleBasemapChange(basemap.id)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-risk-moderate text-surface-deep'
                      : 'text-slate-200 hover:text-slate-100'
                  }`}
                >
                  {basemap.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleResetView}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-surface-deep/90 px-3 py-2 text-xs font-semibold text-slate-200 shadow-md backdrop-blur-md transition-colors hover:border-slate-500 hover:text-slate-100"
          >
            Centrar Ensenada
          </button>
        </div>

        {/* Tarjeta flotante de detalle de colonia seleccionada */}
        {selectedZone && (
          <div className="pointer-events-none absolute inset-x-3 bottom-4 z-10 flex justify-center sm:inset-x-auto sm:left-4 sm:justify-start">
            <div className="pointer-events-auto w-full max-w-sm rounded-xl border border-slate-700/90 bg-surface-deep/95 p-4 shadow-xl backdrop-blur-md">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-flex items-center rounded-full bg-risk-moderate/15 px-2 py-0.5 text-[11px] font-semibold text-risk-moderate ring-1 ring-risk-moderate/35">
                    {formatRiskLevel(selectedZone.riskLevel)}
                  </span>
                  <h2 className="mt-1.5 truncate text-base font-bold text-slate-100">
                    {selectedZone.name}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedZoneId(null)}
                  aria-label="Cerrar detalle de colonia"
                  className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-surface-card hover:text-slate-100"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {isMappableRiskZone(selectedZone) ? (
                <div className="mt-3 space-y-2 text-xs text-slate-300">
                  {selectedZone.needsReview && (
                    <p className="rounded-lg border border-slate-700 bg-surface-card/70 px-2.5 py-1.5 text-slate-300">
                      Ubicación aproximada en proceso de verificación ciudadana.
                    </p>
                  )}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="font-mono text-[11px] text-slate-400">
                      {selectedZone.coordinates.lat.toFixed(4)},{' '}
                      {selectedZone.coordinates.lng.toFixed(4)}
                    </span>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${selectedZone.coordinates.lat},${selectedZone.coordinates.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-risk-moderate underline decoration-risk-moderate/40 underline-offset-2 hover:text-amber-300"
                    >
                      Abrir en Google Maps
                    </a>
                  </div>
                </div>
              ) : (
                <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                  Esta colonia figura en el listado preventivo de Ensenada, pero sus coordenadas
                  exactas aún están pendientes de georreferenciación.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}