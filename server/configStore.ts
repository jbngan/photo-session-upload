import fs from "node:fs/promises";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import { configPath, dataDir, sessionsDir } from "./paths.js";
import type { AppConfig, PublicConfig } from "./types.js";
import { countSessions } from "./sessionStore.js";

const defaultSessionDurationMinutes = 60;

async function ensureDirs() {
  await fs.mkdir(sessionsDir(), { recursive: true });
}

async function atomicWriteJson(filePath: string, data: unknown) {
  const tempPath = `${filePath}.tmp`;
  await fs.writeFile(tempPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  await fs.rename(tempPath, filePath);
}

export async function bootstrapConfig() {
  await fs.mkdir(dataDir(), { recursive: true });
  await ensureDirs();

  try {
    await fs.access(configPath());
  } catch {
    const adminPasswordHash = await bcrypt.hash("admin", 12);
    const config: AppConfig = {
      adminPasswordHash,
      sessionDurationMinutes: defaultSessionDurationMinutes,
      apiKeys: []
    };
    await atomicWriteJson(configPath(), config);
  }
}

export async function readConfig(): Promise<AppConfig> {
  await bootstrapConfig();
  const raw = await fs.readFile(configPath(), "utf8");
  const parsed = JSON.parse(raw) as AppConfig;
  return {
    adminPasswordHash: parsed.adminPasswordHash,
    sessionDurationMinutes: parsed.sessionDurationMinutes || defaultSessionDurationMinutes,
    apiKeys: parsed.apiKeys ?? []
  };
}

export async function writeConfig(config: AppConfig) {
  await bootstrapConfig();
  await atomicWriteJson(configPath(), config);
}

export async function verifyAdminPassword(password: string) {
  const config = await readConfig();
  return bcrypt.compare(password, config.adminPasswordHash);
}

export async function setAdminPassword(password: string) {
  const config = await readConfig();
  config.adminPasswordHash = await bcrypt.hash(password, 12);
  await writeConfig(config);
}

export async function verifyApiKey(secret: string | undefined) {
  if (!secret) return false;
  const config = await readConfig();
  for (const key of config.apiKeys) {
    if (await bcrypt.compare(secret, key.secretHash)) return true;
  }
  return false;
}

export async function addApiKey(name: string, secret: string) {
  const config = await readConfig();
  const record = {
    id: uuidv4(),
    name,
    secretHash: await bcrypt.hash(secret, 12),
    createdAt: new Date().toISOString()
  };
  config.apiKeys.push(record);
  await writeConfig(config);
  return { id: record.id, name: record.name, createdAt: record.createdAt };
}

export async function deleteApiKey(id: string) {
  const config = await readConfig();
  config.apiKeys = config.apiKeys.filter((key) => key.id !== id);
  await writeConfig(config);
}

export async function updateSessionDuration(minutes: number) {
  const config = await readConfig();
  config.sessionDurationMinutes = minutes;
  await writeConfig(config);
}

export async function getPublicConfig(): Promise<PublicConfig> {
  const config = await readConfig();
  return {
    sessionDurationMinutes: config.sessionDurationMinutes,
    apiKeys: config.apiKeys.map(({ id, name, createdAt }) => ({ id, name, createdAt })),
    activeSessionCount: await countSessions()
  };
}
