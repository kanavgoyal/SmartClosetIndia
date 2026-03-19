import { NextRequest } from "next/server";
import { DELETE, POST } from "@/app/api/uploads/wardrobe/route";

const requireCurrentUser = vi.fn();
const uploadWardrobeImage = vi.fn();
const deleteObject = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  requireCurrentUser: () => requireCurrentUser(),
}));

vi.mock("@/lib/storage", () => ({
  getImageStorageProvider: () => ({
    uploadWardrobeImage: (...args: unknown[]) => uploadWardrobeImage(...args),
    deleteObject: (...args: unknown[]) => deleteObject(...args),
  }),
}));

describe("wardrobe upload route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireCurrentUser.mockResolvedValue({ id: "user-1" });
  });

  it("rejects non-multipart upload requests", async () => {
    const request = {
      headers: new Headers({ "content-type": "application/json" }),
    } as NextRequest;

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(415);
    expect(body.message).toMatch(/multipart form data/i);
  });

  it("rejects invalid deletion payloads", async () => {
    const request = {
      headers: new Headers({ "content-type": "application/json" }),
      json: vi.fn().mockResolvedValue({ storageKey: "../unsafe" }),
    } as unknown as NextRequest;

    const response = await DELETE(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.message).toMatch(/storage key is invalid/i);
    expect(deleteObject).not.toHaveBeenCalled();
  });

  it("maps provider storage-scope failures to a 400 response", async () => {
    deleteObject.mockRejectedValue(new Error("Invalid storage key."));

    const request = {
      headers: new Headers({ "content-type": "application/json" }),
      json: vi.fn().mockResolvedValue({
        storageKey: "uploads/wardrobe/user-1/file.jpg",
      }),
    } as unknown as NextRequest;

    const response = await DELETE(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.message).toMatch(/storage key is invalid/i);
  });
});
