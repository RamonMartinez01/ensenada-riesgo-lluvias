export type {
  DailyForecast,
  RainAlertLevel,
  WeatherCondition,
  WeatherForecastMetadata,
  WeatherForecastResponse,
} from './model/types';

export type { FetchForecastOptions } from './api/weatherService';

export { getEnsenadaForecast } from './api/weatherService';