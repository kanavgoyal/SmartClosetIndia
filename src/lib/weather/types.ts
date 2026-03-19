export type WeatherLookupInput = {
  city: string;
};

export type WeatherSnapshot = {
  city: string;
  temperatureC: number | null;
  condition: string;
  precipitation: boolean;
  fetchedAt: Date;
  provider: string;
  stale: boolean;
};

export type WeatherProvider = {
  name: string;
  getCurrentWeather(input: WeatherLookupInput): Promise<WeatherSnapshot>;
};

export type WeatherResolution = {
  weather: WeatherSnapshot | null;
  degraded: boolean;
  reason: "fresh" | "cache" | "fallback" | "unavailable";
};

