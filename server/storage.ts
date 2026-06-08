import path from "node:path";
import { S3Client, PutObjectCommand, DeleteObjectsCommand } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { v4 as uuidv4 } from "uuid";
import type { UploadedImage } from "./types.js";

const imageExtensionByMime: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/heic": "heic",
  "image/heif": "heif"
};

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env: ${name}`);
  return value;
}

function s3Client() {
  return new S3Client({
    endpoint: requiredEnv("S3_ENDPOINT"),
    region: process.env.S3_REGION || "auto",
    credentials: {
      accessKeyId: requiredEnv("S3_ACCESS_KEY_ID"),
      secretAccessKey: requiredEnv("S3_SECRET_ACCESS_KEY")
    },
    forcePathStyle: true
  });
}

function publicUrlForKey(key: string) {
  return `${requiredEnv("S3_PUBLIC_BASE_URL").replace(/\/$/, "")}/${key}`;
}

export function thumbnailFilename(filename: string) {
  const ext = path.extname(filename);
  const base = filename.slice(0, filename.length - ext.length);
  return `${base}_thumbnail${ext}`;
}

export async function uploadImage(sessionId: string, file: Express.Multer.File): Promise<UploadedImage> {
  if (!file.mimetype.startsWith("image/")) {
    throw Object.assign(new Error("Only image uploads are allowed"), { statusCode: 400 });
  }

  const ext = imageExtensionByMime[file.mimetype] ?? (path.extname(file.originalname).replace(".", "") || "jpg");
  const id = uuidv4();
  const filename = `${id}.${ext}`;
  const thumbName = thumbnailFilename(filename);
  const key = `sessions/${sessionId}/${filename}`;
  const thumbnailKey = `sessions/${sessionId}/${thumbName}`;
  const bucket = requiredEnv("S3_BUCKET");
  const client = s3Client();
  const thumbnailBuffer = await sharp(file.buffer)
    .resize(100, 100, { fit: "cover" })
    .toFormat(ext === "png" ? "png" : ext === "webp" ? "webp" : "jpeg")
    .toBuffer();

  await client.send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype
  }));

  await client.send(new PutObjectCommand({
    Bucket: bucket,
    Key: thumbnailKey,
    Body: thumbnailBuffer,
    ContentType: file.mimetype === "image/png" || file.mimetype === "image/webp" ? file.mimetype : "image/jpeg"
  }));

  return {
    id,
    url: publicUrlForKey(key),
    thumbnailUrl: publicUrlForKey(thumbnailKey),
    key,
    thumbnailKey,
    filename,
    thumbnailFilename: thumbName,
    mimeType: file.mimetype,
    size: file.size,
    uploadedAt: new Date().toISOString()
  };
}

export async function deleteStorageObjects(keys: string[]) {
  if (keys.length === 0) return;
  const bucket = requiredEnv("S3_BUCKET");
  const client = s3Client();
  for (let index = 0; index < keys.length; index += 1000) {
    const chunk = keys.slice(index, index + 1000);
    await client.send(new DeleteObjectsCommand({
      Bucket: bucket,
      Delete: {
        Objects: chunk.map((Key) => ({ Key })),
        Quiet: true
      }
    }));
  }
}
