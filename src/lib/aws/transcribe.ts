import {
  GetTranscriptionJobCommand,
  StartTranscriptionJobCommand,
  TranscribeClient,
  type TranscriptionJob,
} from "@aws-sdk/client-transcribe";
import { getServerEnv } from "../env";

let cached: TranscribeClient | undefined;

export function getTranscribeClient(): TranscribeClient {
  if (!cached) {
    cached = new TranscribeClient({ region: getServerEnv().TRANSCRIBE_REGION });
  }
  return cached;
}

export type AudioFormat = "webm" | "mp4" | "m4a" | "mp3" | "wav" | "ogg" | "flac";

export function formatFromKey(key: string): AudioFormat {
  const ext = key.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "webm":
    case "mp4":
    case "m4a":
    case "mp3":
    case "wav":
    case "ogg":
    case "flac":
      return ext;
    default:
      throw new Error("unsupported_audio_format");
  }
}

export async function startTranscriptionJob(
  jobName: string,
  s3Key: string,
): Promise<{ jobName: string; status?: string }> {
  const env = getServerEnv();
  const out = await getTranscribeClient().send(
    new StartTranscriptionJobCommand({
      TranscriptionJobName: jobName,
      LanguageCode: "en-US",
      MediaFormat: formatFromKey(s3Key),
      Media: { MediaFileUri: `s3://${env.BUCKET_NAME}/${s3Key}` },
      JobExecutionSettings: {
        AllowDeferredExecution: false,
        DataAccessRoleArn: env.TRANSCRIBE_DATA_ACCESS_ROLE_ARN,
      },
    }),
  );
  return { jobName: out.TranscriptionJob?.TranscriptionJobName ?? jobName, status: out.TranscriptionJob?.TranscriptionJobStatus };
}

export async function getTranscriptionJob(jobName: string): Promise<TranscriptionJob> {
  const out = await getTranscribeClient().send(
    new GetTranscriptionJobCommand({ TranscriptionJobName: jobName }),
  );
  if (!out.TranscriptionJob) throw new Error("transcription_job_not_found");
  return out.TranscriptionJob;
}
