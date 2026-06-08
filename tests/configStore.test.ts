import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";

async function freshStores() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "capture-config-"));
  process.env.DATA_DIR = dir;
  const configStore = await import("../server/configStore.js");
  return { dir, configStore };
}

describe("config store", () => {
  beforeEach(() => {
    delete process.env.DATA_DIR;
  });

  it("bootstraps hashed default admin password", async () => {
    const { configStore } = await freshStores();
    await configStore.bootstrapConfig();
    expect(await configStore.verifyAdminPassword("admin")).toBe(true);
    const config = await configStore.readConfig();
    expect(config.adminPasswordHash).not.toBe("admin");
  });

  it("stores API key secrets as hashes and verifies them", async () => {
    const { configStore } = await freshStores();
    await configStore.addApiKey("example-client", "super-secret");
    const config = await configStore.readConfig();
    expect(config.apiKeys[0].secretHash).not.toBe("super-secret");
    expect(await configStore.verifyApiKey("super-secret")).toBe(true);
    expect(await configStore.verifyApiKey("wrong-secret")).toBe(false);
  });
});
