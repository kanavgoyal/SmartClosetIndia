import { env } from "@/lib/env";
import { createWeatherProvider } from "@/lib/weather/providers/factory";
import type {
  WeatherLookupInput,
  WeatherProvider,
  WeatherResolution,
  WeatherSnapshot,
} from "@/lib/weather/types";

type CacheEntry = {
  weather: WeatherSnapshot;
  expiresAt: number;
};

const weatherCache = new Map<string, CacheEntry>();

function getCacheKey(input: WeatherLookupInput) {
  return input.city.trim().toLowerCase();
}

function getProviderFromEnv(): WeatherProvider {
  return createWeatherProvider(env.WEATHER_PROVIDER) ?? createWeatherProvider("mock")!;
}

function getFallbackProviderFromEnv(): WeatherProvider | null {
  return createWeatherProvider(env.WEATHER_FALLBACK_PROVIDER);
}

export function clearWeatherCache() {
  weatherCache.clear();
}

export function getCachedWeather(input: WeatherLookupInput) {
  const entry = weatherCache.get(getCacheKey(input));

  if (!entry) {
    return null;
  }

  if (Date.now() > entry.expiresAt) {
    return {
      ...entry.weather,
      stale: true,
    };
  }

  return entry.weather;
}

export function primeWeatherCache(input: WeatherLookupInput, weather: WeatherSnapshot, ttlMs: number) {
  weatherCache.set(getCacheKey(input), {
    weather,
    expiresAt: Date.now() + ttlMs,
  });
}

export class WeatherService {
  constructor(
    private readonly primaryProvider: WeatherProvider = getProviderFromEnv(),
    private readonly fallbackProvider: WeatherProvider | null = getFallbackProviderFromEnv(),
    private readonly ttlMs = env.WEATHER_CACHE_TTL_SECONDS * 1000,
  ) {}

  async getCurrentWeather(input: WeatherLookupInput): Promise<WeatherResolution> {
    const cachedWeather = getCachedWeather(input);

    if (cachedWeather && !cachedWeather.stale) {
      return {
        weather: cachedWeather,
        degraded: false,
        reason: "cache",
      };
    }

    try {
      const weather = await this.primaryProvider.getCurrentWeather(input);
      primeWeatherCache(input, weather, this.ttlMs);

      return {
        weather,
        degraded: false,
        reason: "fresh",
      };
    } catch {
      if (cachedWeather) {
        return {
          weather: cachedWeather,
          degraded: true,
          reason: "cache",
        };
      }

      if (this.fallbackProvider && this.fallbackProvider.name !== this.primaryProvider.name) {
        try {
          const fallbackWeather = await this.fallbackProvider.getCurrentWeather(input);
          primeWeatherCache(input, fallbackWeather, this.ttlMs);

          return {
            weather: fallbackWeather,
            degraded: true,
            reason: "fallback",
          };
        } catch {
          return {
            weather: null,
            degraded: true,
            reason: "unavailable",
          };
        }
      }

      return {
        weather: null,
        degraded: true,
        reason: "unavailable",
      };
    }
  }
}

export function getWeatherService() {
  return new WeatherService();
}
