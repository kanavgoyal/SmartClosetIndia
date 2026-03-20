import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WardrobeImage } from "@/components/shared/wardrobe-image";

describe("WardrobeImage", () => {
  it("falls back to a generated image when the remote src fails", () => {
    render(
      <WardrobeImage
        src="https://example.com/missing-image.jpg"
        alt="White Oxford shirt"
        name="White Oxford shirt"
        category="TOP"
        color="White"
      />,
    );

    const image = screen.getByRole("img", { name: "White Oxford shirt" });
    expect(image).toHaveAttribute("src", "https://example.com/missing-image.jpg");

    fireEvent.error(image);

    expect(image.getAttribute("src")).toMatch(/^data:image\/svg\+xml/);
  });
});
