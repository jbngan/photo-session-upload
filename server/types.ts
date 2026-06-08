export type ApiKeyRecord = {
  id: string;
  name: string;
  secretHash: string;
  createdAt: string;
};

export type AppConfig = {
  adminPasswordHash: string;
  sessionDurationMinutes: number;
  apiKeys: ApiKeyRecord[];
};

export type UploadedImage = {
  id: string;
  url: string;
  thumbnailUrl: string;
  key: string;
  thumbnailKey: string;
  filename: string;
  thumbnailFilename: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
};

export type SessionRecord = {
  sessionId: string;
  createdAt: string;
  updatedAt: string;
  images: UploadedImage[];
};

export type PublicConfig = {
  sessionDurationMinutes: number;
  apiKeys: Array<Pick<ApiKeyRecord, "id" | "name" | "createdAt">>;
  activeSessionCount: number;
};
