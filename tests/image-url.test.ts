import { describe, expect, it } from "vitest";
import { cloudinaryVariant } from "../lib/image-url";

const T = "w_256,q_auto,f_auto";
const base = "https://res.cloudinary.com/demo/image/upload";

describe("cloudinaryVariant", () => {
  it("inserts the transformation before the version segment", () => {
    expect(cloudinaryVariant(`${base}/v123/folder/a.jpg`, T)).toBe(`${base}/${T}/v123/folder/a.jpg`);
  });

  it("works without a version segment", () => {
    expect(cloudinaryVariant(`${base}/folder/a.jpg`, T)).toBe(`${base}/${T}/folder/a.jpg`);
  });

  it("leaves already-transformed URLs alone", () => {
    const url = `${base}/c_fill,w_100/v123/a.jpg`;
    expect(cloudinaryVariant(url, T)).toBe(url);
  });

  it("leaves other hosts, videos and empty values alone", () => {
    expect(cloudinaryVariant("https://example.com/a.jpg", T)).toBe("https://example.com/a.jpg");
    expect(cloudinaryVariant("https://res.cloudinary.com/demo/video/upload/v1/a.mp4", T)).toBe(
      "https://res.cloudinary.com/demo/video/upload/v1/a.mp4",
    );
    expect(cloudinaryVariant(null, T)).toBeNull();
    expect(cloudinaryVariant("", T)).toBe("");
  });
});
