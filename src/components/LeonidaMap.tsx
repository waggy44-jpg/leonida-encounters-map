import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Encounter } from '../types/encounter';
import { ENCOUNTERS_BY_ID, getChainForEncounter } from '../data/encounters';
import { getMapBounds, getPaddedMaxBounds, mapMeta, toLatLng } from '../utils/mapCoords';

interface LeonidaMapProps {
  encounters: Encounter[];
  selectedId: number | null;
  completedIds: Set<number>;
  compactPins: boolean;
  isExpandedLayout: boolean;
  resetSignal: number;
  zoomInSignal: number;
  zoomOutSignal: number;
  onSelectPin: (id: number) => void;
  onDismissSelection: () => void;
}

function buildPinHtml(
  enc: Encounter,
  isDone: boolean,
  isSelected: boolean,
  isChainSibling: boolean,
  isDimmed: boolean,
  isCompact: boolean
): string {
  const classes = ['leonida-pin-hit'];
  if (isDone) classes.push('leonida-pin-hit--done');
  if (isSelected) classes.push('leonida-pin-hit--selected');
  if (isChainSibling && !isSelected) classes.push('leonida-pin-hit--chain');
  if (isDimmed) classes.push('leonida-pin-hit--dimmed');
  if (isCompact) classes.push('leonida-pin-hit--compact');

  const coreClass = `leonida-pin-core leonida-pin-core--${enc.category}`;
  const pulse = isSelected ? '<span class="leonida-pin-pulse"></span>' : '';
  const doneBadge = isDone ? '<span class="leonida-pin-done-badge">✓</span>' : '';

  return `<div class="${classes.join(' ')}" aria-label="Pin #${enc.id}: ${enc.title}">
    ${pulse}
    <div class="${coreClass}">
      <span>${enc.id}</span>
      ${doneBadge}
    </div>
  </div>`;
}

function createPinIcon(
  enc: Encounter,
  isDone: boolean,
  isSelected: boolean,
  isChainSibling: boolean,
  isDimmed: boolean,
  isCompact: boolean
): L.DivIcon {
  return L.divIcon({
    className: 'leonida-pin-wrapper',
    html: buildPinHtml(enc, isDone, isSelected, isChainSibling, isDimmed, isCompact),
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
}

export function LeonidaMap({
  encounters,
  selectedId,
  completedIds,
  compactPins,
  isExpandedLayout,
  resetSignal,
  zoomInSignal,
  zoomOutSignal,
  onSelectPin,
  onDismissSelection,
}: LeonidaMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const chainLayerRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<Map<number, L.Marker>>(new Map());
  const onSelectRef = useRef(onSelectPin);
  const onDismissRef = useRef(onDismissSelection);
  onSelectRef.current = onSelectPin;
  onDismissRef.current = onDismissSelection;

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      crs: L.CRS.Simple,
      minZoom: 1,
      maxZoom: mapMeta.maxZoom + 1,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      wheelPxPerZoomLevel: 90,
      tapTolerance: 24,
      attributionControl: false,
      zoomControl: false,
      bounceAtZoomLimits: true,
      maxBounds: getPaddedMaxBounds(),
      maxBoundsViscosity: 0.85,
    });

    const bounds = getMapBounds();
    L.tileLayer(`${import.meta.env.BASE_URL}tiles/{z}/{x}/{y}.webp`, {
      tileSize: mapMeta.tileSize,
      minZoom: 0,
      maxZoom: mapMeta.maxZoom + 1,
      maxNativeZoom: mapMeta.maxZoom,
      noWrap: true,
      bounds,
      keepBuffer: 4,
    }).addTo(map);

    map.fitBounds(bounds, { padding: [14, 14] });

    const chainLayer = L.layerGroup().addTo(map);
    const markersLayer = L.layerGroup().addTo(map);

    map.on('click', () => {
      onDismissRef.current();
    });

    // Ensure Galaxy Z Fold 7 fold/unfold/rotation updates map viewport cleanly
    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    ro.observe(el);

    mapRef.current = map;
    chainLayerRef.current = chainLayer;
    markersLayerRef.current = markersLayer;

    return () => {
      ro.disconnect();
      markerMapRef.current.clear();
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      chainLayerRef.current = null;
    };
  }, []);

  // Reset view when user taps Reset View
  useEffect(() => {
    if (resetSignal === 0 || !mapRef.current) return;
    mapRef.current.flyToBounds(getMapBounds(), {
      padding: [16, 16],
      duration: 0.5,
    });
  }, [resetSignal]);

  // Mobile zoom controls
  useEffect(() => {
    if (zoomInSignal === 0 || !mapRef.current) return;
    mapRef.current.zoomIn(0.75);
  }, [zoomInSignal]);

  useEffect(() => {
    if (zoomOutSignal === 0 || !mapRef.current) return;
    mapRef.current.zoomOut(0.75);
  }, [zoomOutSignal]);

  // Smoothly fly & offset selected pin into visible area (beside side sheet on Fold 7 unfolded, above Peek sheet on phone)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || selectedId === null) return;
    const enc = ENCOUNTERS_BY_ID.get(selectedId);
    if (!enc) return;

    const targetLatLng = L.latLng(toLatLng(enc.coords));
    const targetZoom = Math.max(map.getZoom(), 3.5);
    const point = map.project(targetLatLng, targetZoom);
    const size = map.getSize();

    const offsetPoint = isExpandedLayout
      ? L.point(point.x - Math.min(195, size.x * 0.22), point.y)
      : L.point(point.x, point.y + size.y * 0.19);

    const offsetLatLng = map.unproject(offsetPoint, targetZoom);

    map.flyTo(offsetLatLng, targetZoom, {
      duration: 0.45,
      easeLinearity: 0.3,
    });
  }, [selectedId, isExpandedLayout]);

  // Update markers stably (never destroy/recreate existing markers mid-tap)
  useEffect(() => {
    const markersLayer = markersLayerRef.current;
    const chainLayer = chainLayerRef.current;
    if (!markersLayer || !chainLayer) return;

    const selectedEnc = selectedId !== null ? ENCOUNTERS_BY_ID.get(selectedId) : undefined;
    const chain = selectedEnc ? getChainForEncounter(selectedEnc) : [];
    const chainIds = new Set(chain.map((c) => c.id));

    chainLayer.clearLayers();
    if (chain.length > 1) {
      const latLngs = chain.map((c) => toLatLng(c.coords));
      L.polyline(latLngs, {
        color: '#00e5ff',
        weight: 3,
        opacity: 0.9,
        className: 'leonida-chain-line',
        interactive: false,
      }).addTo(chainLayer);
    }

    const activeIds = new Set(encounters.map((e) => e.id));
    for (const [id, marker] of markerMapRef.current.entries()) {
      if (!activeIds.has(id)) {
        markersLayer.removeLayer(marker);
        markerMapRef.current.delete(id);
      }
    }

    for (const enc of encounters) {
      const isSelected = enc.id === selectedId;
      const isDone = completedIds.has(enc.id);
      const isChainSibling = chainIds.has(enc.id);
      const isDimmed = selectedId !== null && !isSelected && !isChainSibling;
      const zOffset = isSelected ? 1000 : isChainSibling ? 500 : isDone ? -100 : 100;
      const icon = createPinIcon(enc, isDone, isSelected, isChainSibling, isDimmed, compactPins);

      const existing = markerMapRef.current.get(enc.id);
      if (existing) {
        existing.setIcon(icon);
        existing.setZIndexOffset(zOffset);
      } else {
        const marker = L.marker(toLatLng(enc.coords), {
          icon,
          zIndexOffset: zOffset,
        });
        marker.on('click', (ev) => {
          L.DomEvent.stopPropagation(ev);
          onSelectRef.current(enc.id);
        });
        marker.addTo(markersLayer);
        markerMapRef.current.set(enc.id, marker);
      }
    }
  }, [encounters, selectedId, completedIds, compactPins]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-0 isolate"
      style={{ backgroundColor: mapMeta.oceanColor }}
    />
  );
}
