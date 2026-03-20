import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ClothingImageSource } from "@prisma/client";
import { ClothingImageUploader } from "@/components/wardrobe/clothing-image-uploader";

const { notify } = vi.hoisted(() => ({
  notify: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("@/lib/toast", () => ({
  success: vi.fn(),
  error: vi.fn(),
  notify,
}));

class MockImage {
  onload: null | (() => void) = null;
  onerror: null | (() => void) = null;
  naturalWidth = 1200;
  naturalHeight = 1600;

  set src(_value: string) {
    queueMicrotask(() => {
      this.onload?.();
    });
  }
}

class MockXMLHttpRequest {
  static responseImage = {
    url: "https://example.com/shirt.jpg",
    storageKey: "uploads/wardrobe/user-1/shirt.jpg",
    filename: "shirt.jpg",
    mimeType: "image/jpeg",
    bytes: 1024,
    width: 1200,
    height: 1600,
    source: ClothingImageSource.USER_UPLOAD,
  };

  responseType = "";
  status = 201;
  response = { image: MockXMLHttpRequest.responseImage };
  upload = { onprogress: null as null | ((event: { lengthComputable: boolean; loaded: number; total: number }) => void) };
  onload: null | (() => void) = null;
  onerror: null | (() => void) = null;

  open() {}

  send() {
    this.upload.onprogress?.({
      lengthComputable: true,
      loaded: 1024,
      total: 1024,
    });

    queueMicrotask(() => {
      this.onload?.();
    });
  }
}

describe("ClothingImageUploader", () => {
  const originalImage = global.Image;
  const originalXMLHttpRequest = global.XMLHttpRequest;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    notify.success.mockReset();
    notify.error.mockReset();

    global.Image = MockImage as unknown as typeof Image;
    global.XMLHttpRequest = MockXMLHttpRequest as unknown as typeof XMLHttpRequest;
    URL.createObjectURL = vi.fn(() => "blob:preview");
    URL.revokeObjectURL = vi.fn();
  });

  afterAll(() => {
    global.Image = originalImage;
    global.XMLHttpRequest = originalXMLHttpRequest;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  });

  it("accepts a valid file from the picker and uploads it", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    const { container } = render(
      <ClothingImageUploader
        images={[]}
        onChange={onChange}
        onRemoveImage={vi.fn()}
      />,
    );

    const input = container.querySelector('input[type="file"]');
    expect(input).not.toBeNull();

    const file = new File(["image"], "shirt.jpg", { type: "image/jpeg" });

    await user.upload(input as HTMLInputElement, file);

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith([
        expect.objectContaining({
          filename: "shirt.jpg",
          isPrimary: true,
        }),
      ]);
    });

    expect(notify.error).not.toHaveBeenCalledWith("Image rejected", "Image filename is required.");
    expect(notify.success).toHaveBeenCalledWith("Image uploaded", "shirt.jpg is ready to attach.");
    expect(screen.queryByText(/image filename is required/i)).not.toBeInTheDocument();
  });
});
