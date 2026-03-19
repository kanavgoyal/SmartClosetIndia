import { getLookPhotoAnalysisProvider } from "@/features/outfit-review/photo-provider";

describe("look photo analysis provider", () => {
  it("returns a safe unsupported response in mock mode", async () => {
    const provider = getLookPhotoAnalysisProvider();
    const result = await provider.analyzeLookPhoto({
      photo: {
        filename: "look.jpg",
        mimeType: "image/jpeg",
        sizeBytes: 2048,
      },
    });

    expect(result.status).toBe("unsupported");
    expect(result.provider).toBe("mock");
    expect(result.notes.join(" ")).toMatch(/not enabled/i);
  });
});
