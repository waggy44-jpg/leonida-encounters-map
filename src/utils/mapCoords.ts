import type { LatLngExpression } from 'leaflet';
import mapMetaRaw from '../data/mapMeta.json';
import type { MapMeta } from '../types/encounter';

export const mapMeta = mapMetaRaw as MapMeta;

/**
 * Converts normalized [x, y] in [0..1000] (x: left->right, y: top->bottom)
 * into Leaflet CRS.Simple [lat, lng] coordinates aligned to the tile pyramid.
 */
export function toLatLng([nx, ny]: [number, number]): [number, number] {
  const lat = -(ny / mapMeta.coordScale) * mapMeta.crsHeight;
  const lng = (nx / mapMeta.coordScale) * mapMeta.crsWidth;
  return [lat, lng];
}

export function getMapBounds(): [[number, number], [number, number]] {
  return [
    [-mapMeta.crsHeight, 0],
    [0, mapMeta.crsWidth],
  ];
}

export function getPaddedMaxBounds(): [[number, number], [number, number]] {
  const padX = mapMeta.crsWidth * 0.25;
  const padY = mapMeta.crsHeight * 0.25;
  return [
    [-mapMeta.crsHeight - padY, -padX],
    [padY, mapMeta.crsWidth + padX],
  ];
}

export function getMapCenter(): LatLngExpression {
  return [-mapMeta.crsHeight * 0.52, mapMeta.crsWidth * 0.52];
}
