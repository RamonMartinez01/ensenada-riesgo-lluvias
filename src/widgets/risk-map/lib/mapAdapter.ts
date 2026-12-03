import {
  isMappableRiskZone,
  type GeoCoordinates,
  type RiskZone,
} from '@/entities/risk-zone';

export const BASEMAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

export const ENSENADA_DEFAULT_CENTER: [number, number] = [-116.5964, 31.835];
export const ENSENADA_DEFAULT_ZOOM = 11.2;
export const ZONE_FOCUS_ZOOM = 14.5;

export interface RiskZoneFeatureProperties {
  readonly id: string;
  readonly name: string;
  readonly riskLevel: RiskZone['riskLevel'];
  readonly needsReview: boolean;
}

export interface RiskZonePointFeature {
  readonly type: 'Feature';
  readonly geometry: {
    readonly type: 'Point';
    readonly coordinates: [number, number];
  };
  readonly properties: RiskZoneFeatureProperties;
}

export interface RiskZoneFeatureCollection {
  readonly type: 'FeatureCollection';
  readonly features: readonly RiskZonePointFeature[];
}

export function toLngLatTuple(coordinates: GeoCoordinates): [number, number] {
  return [coordinates.lng, coordinates.lat];
}

export function buildRiskZonesGeoJSON(
  zones: readonly RiskZone[],
): RiskZoneFeatureCollection {
  const features: RiskZonePointFeature[] = zones
    .filter(isMappableRiskZone)
    .map((zone) => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: toLngLatTuple(zone.coordinates),
      },
      properties: {
        id: zone.id,
        name: zone.name,
        riskLevel: zone.riskLevel,
        needsReview: Boolean(zone.needsReview),
      },
    }));

  return {
    type: 'FeatureCollection',
    features,
  };
}