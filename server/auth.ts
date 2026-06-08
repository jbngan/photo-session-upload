import type { NextFunction, Request, Response } from "express";
import { verifyApiKey } from "./configStore.js";

export async function requireApiKey(req: Request, res: Response, next: NextFunction) {
  const header = req.header("X-API-Key");
  if (!(await verifyApiKey(header))) {
    res.status(401).json({ error: "Invalid API key" });
    return;
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.signedCookies?.capture_admin === "1") {
    next();
    return;
  }
  res.status(401).json({ error: "Admin login required" });
}
