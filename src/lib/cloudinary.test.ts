import { beforeEach, describe, expect, it } from "vitest";
import { isCloudinaryUrl, signParams } from "@/lib/cloudinary";
import { isAllowedImage } from "@/lib/validators/admin-product";

describe("signParams", () => {
  it("matches the example in Cloudinary's documentation", () => {
    const sig = signParams(
      { eager: "w_400,h_300,c_pad|w_260,h_200,c_crop", public_id: "sample_image", timestamp: 1315060510 },
      "abcd",
    );
    expect(sig).toBe("bfd09f95f331f558cbd1320e67aa8d488770583e");
  });

  it("does not depend on the order the params are given in", () => {
    const a = signParams({ folder: "f", timestamp: 1, allowed_formats: "jpg" }, "s");
    const b = signParams({ allowed_formats: "jpg", timestamp: 1, folder: "f" }, "s");
    expect(a).toBe(b);
  });

  it("changes when any param or the secret changes", () => {
    const base = signParams({ folder: "f", timestamp: 1 }, "s");
    expect(signParams({ folder: "g", timestamp: 1 }, "s")).not.toBe(base);
    expect(signParams({ folder: "f", timestamp: 1 }, "t")).not.toBe(base);
  });
});

describe("image URL allow-list", () => {
  beforeEach(() => {
    process.env.CLOUDINARY_CLOUD_NAME = "demo-cloud";
    delete process.env.IMAGE_HOST;
  });

  it("accepts this account's Cloudinary images and /public paths", () => {
    expect(isCloudinaryUrl("https://res.cloudinary.com/demo-cloud/image/upload/v1/plinth/products/a.jpg")).toBe(true);
    expect(isAllowedImage("https://res.cloudinary.com/demo-cloud/image/upload/v1/plinth/products/a.jpg")).toBe(true);
    expect(isAllowedImage("/images/placeholder.svg")).toBe(true);
  });

  it("rejects other clouds, other hosts and plain http", () => {
    expect(isAllowedImage("https://res.cloudinary.com/someone-else/image/upload/v1/a.jpg")).toBe(false);
    expect(isAllowedImage("https://evil.example.com/a.jpg")).toBe(false);
    expect(isAllowedImage("http://res.cloudinary.com/demo-cloud/image/upload/v1/a.jpg")).toBe(false);
  });
});
