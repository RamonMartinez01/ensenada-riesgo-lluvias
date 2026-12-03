export type {
  GeoCoordinates,
  RiskLevel,
  RiskZone,
  RiskZonesMetadata,
  RiskZonesResponse,
} from './model/types';

export type { MappableRiskZone } from './api/riskZoneService';

export {
  getRiskZones,
  getRiskZoneById,
  isMappableRiskZone,
} from './api/riskZoneService';