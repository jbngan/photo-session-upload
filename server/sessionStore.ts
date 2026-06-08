import fs from "node:fs/promises";
import path from "node:path";
import { sessionsDir } from "./paths.js";
import type { SessionRecord, UploadedImage } from "./types.js";

async function ensureSessionsDir() {
  await fs.mkdir(sessionsDir(), { recursive: true });
}

function safeSessionId(sessionId: string) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(sessionId)) {
    throw Object.assign(new Error("Invalid session id"), { statusCode: 400 });
  }
  return sessionId;
}

export function sessionPath(sessionId: string) {
  return path.join(sessionsDir(), `${safeSessionId(sessionId)}.json`);
}

async function atomicWriteJson(filePath: string, data: unknown) {
  const tempPath = `${filePath}.tmp`;
  await fs.writeFile(tempPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  await fs.rename(tempPath, filePath);
}

export async function getSession(sessionId: string): Promise<SessionRecord | null> {
  await ensureSessionsDir();
  try {
    const raw = await fs.readFile(sessionPath(sessionId), "utf8");
    return JSON.parse(raw) as SessionRecord;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function appendImages(sessionId: string, images: UploadedImage[]) {
  await ensureSessionsDir();
  const now = new Date().toISOString();
  const existing = await getSession(sessionId);
  const session: SessionRecord = existing ?? {
    sessionId: safeSessionId(sessionId),
    createdAt: now,
    updatedAt: now,
    images: []
  };
  session.updatedAt = now;
  session.images.push(...images);
  await atomicWriteJson(sessionPath(sessionId), session);
  return session;
}

export async function listSessions() {
  await ensureSessionsDir();
  const files = await fs.readdir(sessionsDir());
  const sessions: SessionRecord[] = [];
  for (const file of files.filter((name) => name.endsWith(".json"))) {
    const raw = await fs.readFile(path.join(sessionsDir(), file), "utf8");
    sessions.push(JSON.parse(raw) as SessionRecord);
  }
  return sessions;
}

export async function countSessions() {
  await ensureSessionsDir();
  const files = await fs.readdir(sessionsDir());
  return files.filter((name) => name.endsWith(".json")).length;
}

export async function deleteSessionFile(sessionId: string) {
  try {
    await fs.unlink(sessionPath(sessionId));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

export function isExpired(session: SessionRecord, durationMinutes: number, now = Date.now()) {
  const updated = new Date(session.updatedAt).getTime();
  return Number.isFinite(updated) && now - updated > durationMinutes * 60_000;
}
