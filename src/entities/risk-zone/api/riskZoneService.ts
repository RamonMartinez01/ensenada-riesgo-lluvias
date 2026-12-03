import { RISK_ZONES_DATA } from '../model/data';
import type { GeoCoordinates, RiskZone, RiskZonesResponse } from '../model/types';

export type MappableRiskZone = RiskZone & {
  readonly coordinates: GeoCoordinates;
};

export function isMappableRiskZone(zone: RiskZone): zone is MappableRiskZone {
  return zone.coordinates !== null;
}

export async function getRiskZones(): Promise<RiskZonesResponse> {
  return RISK_ZONES_DATA;
}

export async function getRiskZoneById(id: string): Promise<RiskZone | null> {
  const normalizedId = id.trim().toLowerCase();
  return RISK_ZONES_DATA.data.find((zone) => zone.id === normalizedId) ?? null;
}