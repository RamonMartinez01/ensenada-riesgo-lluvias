export type WeatherCondition =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'heavy-rain'
  | 'storm'
  | 'unknown';

export type RainAlertLevel = 'none' | 'low' | 'moderate' | 'high';

export interface DailyForecast {
  readonly date: string; // Formato ISO YYYY-MM-DD
  readonly condition: WeatherCondition;
  readonly conditionLabel: string;
  readonly precipitationProbability: number; // 0 - 100 (%)
  readonly precipitationMm: number; // mm acumulados
  readonly tempMax: number; // °C
  readonly tempMin: number; // °C
  readonly windSpeedMaxKmh: number; // km/h
  readonly windGustsMaxKmh: number; // km/h
  readonly alertLevel: RainAlertLevel;
}

export interface WeatherForecastMetadata {
  readonly city: string;
  readonly timezone: string;
  readonly fetchedAt: string; // ISO timestamp
  readonly provider: string;
  readonly attributionUrl: string;
}

export interface WeatherForecastResponse {
  readonly data: readonly DailyForecast[];
  readonly meta: WeatherForecastMetadata;
}