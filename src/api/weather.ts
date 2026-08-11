import { apiClient } from './client';

export interface CurrentWeather {
  temperature: number;
  apparentTemperature: number;
  weatherCode: number;
  windSpeed: number;
  humidity: number;
  snowDepth: number; // m (snowpack on the ground)
  time: string; // ISO local datetime
}

export interface DailyForecast {
  date: string; // ISO 'YYYY-MM-DD'
  weatherCode: number;
  tempMin: number;
  tempMax: number;
  precipitation: number; // mm
  snowfall: number; // cm
  windMax: number; // km/h
  uvMax: number;
}

export interface AirQuality {
  europeanAqi: number | null;
  pm25: number | null;
  pm10: number | null;
}

/**
 * Clés stables d'un logement à l'autre : `main` est le logement lui-même,
 * `secondary` un point d'altitude optionnel. Un logement sans point secondaire
 * ne renvoie qu'une entrée — ne jamais coder en dur une clé de logement.
 */
export type LocationKey = 'main' | 'secondary';

export interface LocationForecast {
  key: LocationKey;
  name: string;
  latitude: number;
  longitude: number;
  elevation: number; // m
  current: CurrentWeather;
  daily: DailyForecast[];
  airQuality: AirQuality;
}

export interface WeatherForecast {
  timezone: string;
  locations: LocationForecast[];
}

export const weatherApi = {
  // `property` est obligatoire dès que l'utilisateur est membre de plusieurs
  // logements (422 sinon) — cf. API.md §12.
  get: (property?: string | null) =>
    apiClient.get<WeatherForecast>('/api/weather', { params: property ? { property } : undefined }),
};
