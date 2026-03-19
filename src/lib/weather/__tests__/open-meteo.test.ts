import { OpenMeteoWeatherProvider } from "@/lib/weather/providers/open-meteo";

describe("OpenMeteoWeatherProvider", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("maps geocoding and forecast responses into a normalized snapshot", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [{ latitude: 12.97, longitude: 77.59, name: "Bengaluru" }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          current: {
            temperature_2m: 24,
            weather_code: 63,
            rain: 1.4,
            showers: 0,
          },
        }),
      });

    global.fetch = fetchMock as typeof fetch;

    const provider = new OpenMeteoWeatherProvider();
    const weather = await provider.getCurrentWeather({ city: "Bengaluru" });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(weather).toMatchObject({
      city: "Bengaluru",
      temperatureC: 24,
      condition: "rainy",
      precipitation: true,
      provider: "open-meteo",
      stale: false,
    });
  });

  it("throws when the city cannot be geocoded", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ results: [] }),
    }) as typeof fetch;

    const provider = new OpenMeteoWeatherProvider();

    await expect(provider.getCurrentWeather({ city: "Unknown" })).rejects.toThrow(
      /no weather location match/i,
    );
  });
});
