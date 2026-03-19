import { MockWeatherProvider } from "@/lib/weather/providers/mock";

describe("MockWeatherProvider", () => {
  it("returns deterministic weather for the same city", async () => {
    const provider = new MockWeatherProvider();

    const [first, second] = await Promise.all([
      provider.getCurrentWeather({ city: "Bengaluru" }),
      provider.getCurrentWeather({ city: "Bengaluru" }),
    ]);

    expect(first.city).toBe("Bengaluru");
    expect(second.city).toBe("Bengaluru");
    expect(first.temperatureC).toBe(second.temperatureC);
    expect(first.condition).toBe(second.condition);
    expect(first.precipitation).toBe(second.precipitation);
    expect(first.provider).toBe("mock");
  });

  it("varies weather by city hash", async () => {
    const provider = new MockWeatherProvider();

    const bengaluru = await provider.getCurrentWeather({ city: "Bengaluru" });
    const mumbai = await provider.getCurrentWeather({ city: "Mumbai" });

    expect({
      temperatureC: bengaluru.temperatureC,
      condition: bengaluru.condition,
      precipitation: bengaluru.precipitation,
    }).not.toEqual({
      temperatureC: mumbai.temperatureC,
      condition: mumbai.condition,
      precipitation: mumbai.precipitation,
    });
  });
});
