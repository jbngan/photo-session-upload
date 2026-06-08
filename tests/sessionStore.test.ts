import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { UploadedImage } from "../server/types.js";

async function freshStore() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "capture-session-"));
  process.env.DATA_DIR = dir;
  return import("../server/sessionStore.js");
}

function image(id: string): UploadedImage {
  return {
    id,
    url: `https://cdn.test/${id}.jpg`,
    thumbnailUrl: `https://cdn.test/${id}_thumbnail.jpg`,
    key: `sessions/s/${id}.jpg`,
    thumbnailKey: `sessions/s/${id}_thumbnail.jpg`,
    filename: `${id}.jpg`,
    thumbnailFilename: `${id}_thumbnail.jpg`,
    mimeType: "image/jpeg",
    size: 100,
    uploadedAt: new Date().toISOString()
  };
}

describe("session store", () => {
  it("appends images to a JSON session", async () => {
    const store = await freshStore();
    await store.appendImages("abc123", [image("one")]);
    await store.appendImages("abc123", [image("two")]);
    const session = await store.getSession("abc123");
    expect(session?.images.map((item: UploadedImage) => item.id)).toEqual(["one", "two"]);
  });

  it("rejects unsafe session ids", async () => {
    const store = await freshStore();
    await expect(store.getSession("../bad")).rejects.toThrow("Invalid session id");
  });

  it("detects expired sessions by updatedAt", async () => {
    const store = await freshStore();
    expect(store.isExpired({ sessionId: "s", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z", images: [] }, 10, Date.parse("2026-01-01T00:11:00Z"))).toBe(true);
  });
});
