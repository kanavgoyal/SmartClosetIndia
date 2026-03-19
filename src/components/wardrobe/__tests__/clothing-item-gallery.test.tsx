import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ClothingImageSource } from "@prisma/client";
import { ClothingItemGallery } from "@/components/wardrobe/clothing-item-gallery";

describe("ClothingItemGallery", () => {
  it("renders an empty state when no images exist", () => {
    render(<ClothingItemGallery images={[]} itemName="Oxford Shirt" />);

    expect(screen.getByText(/no item imagery uploaded yet/i)).toBeInTheDocument();
  });

  it("switches the selected preview when a thumbnail is clicked", async () => {
    const user = userEvent.setup();

    render(
      <ClothingItemGallery
        itemName="Oxford Shirt"
        images={[
          {
            url: "https://example.com/front.jpg",
            storageKey: "uploads/front.jpg",
            filename: "front.jpg",
            mimeType: "image/jpeg",
            bytes: 1200,
            source: ClothingImageSource.USER_UPLOAD,
            isPrimary: true,
          },
          {
            url: "https://example.com/back.jpg",
            storageKey: "uploads/back.jpg",
            filename: "back.jpg",
            mimeType: "image/jpeg",
            bytes: 1300,
            source: ClothingImageSource.USER_UPLOAD,
            isPrimary: false,
          },
        ]}
      />,
    );

    const mainImage = screen.getAllByAltText(/shirt|front|back/i)[0] as HTMLImageElement;
    expect(mainImage.src).toContain("front.jpg");

    const thumbnailButtons = screen.getAllByRole("button");
    await user.click(thumbnailButtons[1]);

    expect((screen.getAllByAltText(/shirt|front|back/i)[0] as HTMLImageElement).src).toContain("back.jpg");
  });
});
