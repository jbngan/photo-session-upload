import "dotenv/config";
import path from "node:path";
import express, { type NextFunction, type Request, type Response } from "express";
import cookieParser from "cookie-parser";
import multer from "multer";
import { bootstrapConfig, addApiKey, deleteApiKey, getPublicConfig, setAdminPassword, updateSessionDuration, verifyAdminPassword } from "./configStore.js";
import { requireAdmin, requireApiKey } from "./auth.js";
import { appendImages, deleteSessionFile, getSession } from "./sessionStore.js";
import { deleteStorageObjects, uploadImage } from "./storage.js";
import { clientDistDir } from "./paths.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: 10,
    fileSize: 25 * 1024 * 1024
  },
  fileFilter: (_req, file, cb) => {
    cb(null, file.mimetype.startsWith("image/"));
  }
});

function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

export async function createApp() {
  await bootstrapConfig();
  const app = express();
  const cookieSecret = process.env.COOKIE_SECRET || "dev-cookie-secret-change-me";

  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser(cookieSecret));

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.get("/api/session/:sessionId", requireApiKey, asyncHandler(async (req, res) => {
    const session = await getSession(req.params.sessionId);
    res.json({
      sessionId: req.params.sessionId,
      urls: session?.images.map((image) => image.url) ?? [],
      thumbnails: session?.images.map((image) => image.thumbnailUrl) ?? []
    });
  }));

  app.post("/api/session/:sessionId/keep", requireApiKey, asyncHandler(async (req, res) => {
    const keepUrls = Array.isArray(req.body?.keep_urls) ? req.body.keep_urls : null;
    if (!keepUrls || !keepUrls.every((url: unknown) => typeof url === "string")) {
      res.status(400).json({ error: "keep_urls must be an array of URLs" });
      return;
    }

    const keepSet = new Set(keepUrls);
    const session = await getSession(req.params.sessionId);
    if (!session) {
      res.json({ kept: keepUrls.length, deleted: 0 });
      return;
    }

    const deleteKeys = session.images
      .filter((image) => !keepSet.has(image.url))
      .flatMap((image) => [image.key, image.thumbnailKey]);
    await deleteStorageObjects(deleteKeys);
    await deleteSessionFile(req.params.sessionId);
    res.json({ kept: session.images.length - deleteKeys.length / 2, deleted: deleteKeys.length / 2 });
  }));

  app.post("/upload/:sessionId", upload.array("photos", 10), asyncHandler(async (req, res) => {
    const files = (req.files ?? []) as Express.Multer.File[];
    if (files.length === 0) {
      res.status(400).json({ error: "At least one image is required" });
      return;
    }
    if (files.length > 10) {
      res.status(400).json({ error: "Only 10 images are allowed per upload" });
      return;
    }

    const images = [];
    for (const file of files) {
      images.push(await uploadImage(req.params.sessionId, file));
    }
    const session = await appendImages(req.params.sessionId, images);
    res.json({
      sessionId: session.sessionId,
      urls: images.map((image) => image.url),
      thumbnails: images.map((image) => image.thumbnailUrl)
    });
  }));

  app.post("/admin-api/login", asyncHandler(async (req, res) => {
    if (typeof req.body?.password !== "string") {
      res.status(400).json({ error: "Password is required" });
      return;
    }
    if (!(await verifyAdminPassword(req.body.password))) {
      res.status(401).json({ error: "Invalid password" });
      return;
    }
    res.cookie("capture_admin", "1", {
      httpOnly: true,
      sameSite: "lax",
      signed: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 8 * 60 * 60 * 1000
    });
    res.json({ ok: true });
  }));

  app.post("/admin-api/logout", requireAdmin, (_req, res) => {
    res.clearCookie("capture_admin");
    res.json({ ok: true });
  });

  app.get("/admin-api/config", requireAdmin, asyncHandler(async (_req, res) => {
    res.json(await getPublicConfig());
  }));

  app.put("/admin-api/config/session-duration", requireAdmin, asyncHandler(async (req, res) => {
    const minutes = Number(req.body?.sessionDurationMinutes);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 30) {
      res.status(400).json({ error: "Session duration must be 1-30 minutes" });
      return;
    }
    await updateSessionDuration(minutes);
    res.json(await getPublicConfig());
  }));

  app.put("/admin-api/password", requireAdmin, asyncHandler(async (req, res) => {
    if (typeof req.body?.password !== "string" || req.body.password.length < 4) {
      res.status(400).json({ error: "Password must be at least 4 characters" });
      return;
    }
    await setAdminPassword(req.body.password);
    res.json({ ok: true });
  }));

  app.post("/admin-api/api-keys", requireAdmin, asyncHandler(async (req, res) => {
    const { name, secret } = req.body ?? {};
    if (typeof name !== "string" || !name.trim() || typeof secret !== "string" || secret.length < 8) {
      res.status(400).json({ error: "Name is required and secret must be at least 8 characters" });
      return;
    }
    const key = await addApiKey(name.trim(), secret);
    res.status(201).json(key);
  }));

  app.delete("/admin-api/api-keys/:id", requireAdmin, asyncHandler(async (req, res) => {
    await deleteApiKey(req.params.id);
    res.json({ ok: true });
  }));

  if (process.env.NODE_ENV === "production") {
    app.use(express.static(clientDistDir));
    app.get(["/", "/admin", "/start/:sessionId"], (_req, res) => {
      res.sendFile(path.join(clientDistDir, "index.html"));
    });
  } else if (process.env.VITEST !== "true") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }

  app.use((error: Error & { statusCode?: number }, _req: Request, res: Response, _next: NextFunction) => {
    console.error(error);
    res.status(error.statusCode ?? 500).json({ error: error.message || "Server error" });
  });

  return app;
}
