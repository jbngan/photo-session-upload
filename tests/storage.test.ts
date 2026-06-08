import { describe, expect, it } from "vitest";
import { thumbnailFilename } from "../server/storage.js";

describe("storage helpers", () => {
  it("adds thumbnail suffix before extension", () => {
    expect(thumbnailFilename("abc.jpg")).toBe("abc_thumbnail.jpg");
    expect(thumbnailFilename("photo.final.png")).toBe("photo.final_thumbnail.png");
  });
});
