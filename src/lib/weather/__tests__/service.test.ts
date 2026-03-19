import { clearWeatherCache, primeWeatherCache, WeatherService } from "@/lib/weather/service";
import type { WeatherProvider, WeatherSnapshot } from "@/lib/weather/types";

function createWeatherSnapshot(overrides: Partial<WeatherSnapshot> = {}): WeatherSnapshot {
  return {
    city: "Bengaluru",
    temperatureC: 24,
    condition: "clear",
    precipitation: false,
    fetchedAt: new Date("2026-03-19T08:00:00.000Z"),
    provider: "test",
    stale: false,
    ...overrides,
  };
}

function createProvider(name: string, implementation: WeatherProvider["getCurrentWeather"]): WeatherProvider {
  return {
    name,
    getCurrentWeather: implementation,
  };
}

describe("WeatherService", () => {
  beforeEach(() => {
    clearWeatherCache();
    vi.useRealTimers();
  });

  it("returns cached weather without calling the provider when cache is fresh", async () => {
    const provider = createProvider("primary", vi.fn());

    primeWeatherCache(
      { city: "Bengaluru" },
      createWeatherSnapshot({ provider: "cache" }),
      60_000,
    );

    const service = new WeatherService(provider, null, 60_000);
    const result = await service.getCurrentWeather({ city: "Bengaluru" });

    expect(result).toEqual({
      weather: expect.objectContaining({
        city: "Bengaluru",
        provider: "cache",
        stale: false,
      }),
      degraded: false,
      reason: "cache",
    });
    expect(provider.getCurrentWeather).not.toHaveBeenCalled();
  });

  it("falls back to stale cache when the primary provider fails", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-19T08:00:00.000Z"));

    primeWeatherCache(
      { city: "Bengaluru" },
      createWeatherSnapshot({ provider: "cache" }),
      1_000,
    );

    vi.advanceTimersByTime(5_000);

    const provider = createProvider("primary", vi.fn().mockRejectedValue(new Error("offline")));
    const service = new WeatherService(provider, null, 60_000);
    const result = await service.getCurrentWeather({ city: "Bengaluru" });

    expect(result).toEqual({
      weather: expect.objectContaining({
        city: "Bengaluru",
        provider: "cache",
        stale: true,
      }),
      degraded: true,
      reason: "cache",
    });
  });

  it("uses the fallback provider when the primary provider fails without cache", async () => {
    const primary = createProvider("primary", vi.fn().mockRejectedValue(new Error("offline")));
    const fallback = createProvider(
      "fallback",
      vi.fn().mockResolvedValue(createWeatherSnapshot({ provider: "fallback" })),
    );

    const service = new WeatherService(primary, fallback, 60_000);
    const result = await service.getCurrentWeather({ city: "Bengaluru" });

    expect(result).toEqual({
      weather: expect.objectContaining({
        city: "Bengaluru",
        provider: "fallback",
        stale: false,
      }),
      degraded: true,
      reason: "fallback",
    });
    expect(fallback.getCurrentWeather).toHaveBeenCalledTimes(1);
  });

  it("degrades gracefully when all weather providers fail", async () => {
    const primary = createProvider("primary", vi.fn().mockRejectedValue(new Error("offline")));
    const fallback = createProvider("fallback", vi.fn().mockRejectedValue(new Error("down")));

    const service = new WeatherService(primary, fallback, 60_000);
    const result = await service.getCurrentWeather({ city: "Bengaluru" });

    expect(result).toEqual({
      weather: null,
      degraded: true,
      reason: "unavailable",
    });
  });
});
