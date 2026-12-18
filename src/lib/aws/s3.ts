import {
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getServerEnv } from "../env";

let cached: S3Client | undefined;

export function getS3Client(): S3Client {
  if (!cached) {
    cached = new S3Client({ region: getServerEnv().BUCKET_REGION });
  }
  return cached;
}

export function bucketName(): string {
  return getServerEnv().BUCKET_NAME;
}

export async function presignPut(
  key: string,
  contentType: string,
  expiresInSeconds = 600,
): Promise<string> {
  const cmd = new PutObjectCommand({ Bucket: bucketName(), Key: key, ContentType: contentType });
  return getSignedUrl(getS3Client(), cmd, { expiresIn: expiresInSeconds });
}

export async function presignGet(key: string, expiresInSeconds = 3600): Promise<string> {
  const cmd = new GetObjectCommand({ Bucket: bucketName(), Key: key });
  return getSignedUrl(getS3Client(), cmd, { expiresIn: expiresInSeconds });
}

export async function headObject(
  key: string,
): Promise<{ contentLength: number; contentType?: string }> {
  const out = await getS3Client().send(
    new HeadObjectCommand({ Bucket: bucketName(), Key: key }),
  );
  return { contentLength: out.ContentLength ?? 0, contentType: out.ContentType };
}
