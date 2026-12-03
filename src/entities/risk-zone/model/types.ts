// src/entities/risk-zone/model/types.ts

export interface GeoCoordinates {
    readonly lat: number;
    readonly lng: number;
}

export type RiskLevel = 'low' | 'moderate' | 'high';

export interface RiskZone {
    readonly id: string;
    readonly name: string;
    readonly coordinates: GeoCoordinates | null;
    readonly riskLevel: RiskLevel;
    readonly approxRadiusMeters?: number;
    readonly notes?: string;
    readonly needsReview?: boolean;
}

export interface RiskZonesMetadata {
    readonly city: string;
    readonly state: string;
    readonly lastUpdated: string; // Formato ISO YYY-MM-DD
    readonly source: string;
    readonly emergencyPhone: string;
}

export interface RiskZonesResponse {
    readonly data: readonly RiskZone[];
    readonly meta: RiskZonesMetadata;
}