import path from "node:path";

export const rootDir = process.cwd();
export const clientDistDir = path.join(rootDir, "dist-client");

export function dataDir() {
  return path.resolve(process.env.DATA_DIR ?? path.join(rootDir, "data"));
}

export function sessionsDir() {
  return path.join(dataDir(), "sessions");
}

export function configPath() {
  return path.join(dataDir(), "config.json");
}
