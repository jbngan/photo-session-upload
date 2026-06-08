import "dotenv/config";
import {
  DeleteObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client
} from "@aws-sdk/client-s3";

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env: ${name}`);
  }
  return value;
}

function createClient() {
  if (process.env.SE_REGION && !process.env.S3_REGION) {
    console.warn("Warning: found SE_REGION, but this app uses S3_REGION. Defaulting to auto.");
  }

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

async function main() {
  const bucket = requiredEnv("S3_BUCKET");
  const endpoint = requiredEnv("S3_ENDPOINT");
  const accessKeyId = requiredEnv("S3_ACCESS_KEY_ID");
  const publicBaseUrl = requiredEnv("S3_PUBLIC_BASE_URL").replace(/\/$/, "");
  const key = `capture-s3-test/${Date.now()}-${Math.random().toString(16).slice(2)}.txt`;
  const body = `capture s3 test ${new Date().toISOString()}\n`;
  const client = createClient();
  const endpointUrl = new URL(endpoint);

  if (endpointUrl.pathname !== "/") {
    console.warn("Warning: S3_ENDPOINT should not include the bucket path.");
    console.warn(`Use S3_ENDPOINT=${endpointUrl.origin}`);
    console.warn(`Use S3_BUCKET=${bucket}`);
  }

  if (accessKeyId.startsWith("cfat_") || requiredEnv("S3_SECRET_ACCESS_KEY").startsWith("cfat_")) {
    console.warn("Warning: cfat_ values are Cloudflare API tokens, not S3 Access Key ID / Secret Access Key credentials.");
  }

  console.log(`Endpoint: ${endpoint}`);
  console.log(`Bucket: ${bucket}`);
  console.log(`Access key id: ${accessKeyId.slice(0, 4)}...${accessKeyId.slice(-4)}`);
  console.log("Checking bucket access...");
  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
    console.log(`OK: bucket is reachable: ${bucket}`);
  } catch (error) {
    const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
    console.warn(`Warning: HeadBucket failed with HTTP ${status ?? "unknown"}. Trying object upload anyway.`);
  }

  console.log("Uploading test object...");
  await client.send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: body,
    ContentType: "text/plain"
  }));
  console.log(`OK: uploaded ${key}`);

  console.log("Checking uploaded object metadata...");
  await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
  console.log("OK: object exists");

  console.log("Deleting test object...");
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  console.log("OK: test object deleted");

  console.log(`Public URL format would be: ${publicBaseUrl}/${key}`);
}

main().catch((error) => {
  console.error("S3 configuration check failed:");
  const status = error?.$metadata?.httpStatusCode;
  if (status) console.error(`HTTP status: ${status}`);
  console.error(`Message: ${error?.message || String(error)}`);
  if (status === 401 || status === 403) {
    console.error("Check S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, token permissions, and whether the key belongs to this R2 account.");
  }
  if (status === 404) {
    console.error("Check S3_BUCKET and S3_ENDPOINT account id.");
  }
  process.exitCode = 1;
});
