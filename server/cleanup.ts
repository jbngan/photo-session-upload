import { readConfig } from "./configStore.js";
import { deleteSessionFile, isExpired, listSessions } from "./sessionStore.js";
import { deleteStorageObjects } from "./storage.js";

export async function cleanupExpiredSessions() {
  const config = await readConfig();
  const sessions = await listSessions();

  for (const session of sessions) {
    if (!isExpired(session, config.sessionDurationMinutes)) continue;
    const keys = session.images.flatMap((image) => [image.key, image.thumbnailKey]);
    await deleteStorageObjects(keys);
    await deleteSessionFile(session.sessionId);
  }
}

export function startCleanupJob() {
  const intervalMs = 60_000;
  const run = () => {
    cleanupExpiredSessions().catch((error) => {
      console.error("Session cleanup failed", error);
    });
  };
  run();
  return setInterval(run, intervalMs);
}
