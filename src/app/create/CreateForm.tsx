"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AudioRecorder, type RecordingResult } from "@/components/AudioRecorder";
import { apiFetch, messageForApiError } from "@/lib/client-api";

const MAX_FILE_BYTES = 50 * 1024 * 1024;
const ALLOWED_FILE_MIMES = new Set([
  "audio/webm",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/mp3",
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/ogg",
  "audio/flac",
  "audio/x-flac",
]);

function baseMime(mime: string): string {
  return mime.split(";")[0]!.trim().toLowerCase();
}

export function CreateForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [cookName, setCookName] = useState("");
  const [mode, setMode] = useState<"record" | "upload">("record");
  const [recording, setRecording] = useState<RecordingResult | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [stage, setStage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const createdSlugRef = useRef<string | null>(null);

  const submitting = stage !== null;
  const audioReady = mode === "record" ? recording !== null : file !== null;
  const formValid =
    title.trim().length >= 1 &&
    title.trim().length <= 80 &&
    cookName.trim().length >= 1 &&
    cookName.trim().length <= 60 &&
    consent &&
    audioReady;

  function onFileChange(next: File | null) {
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    setFile(next);
    setFileUrl(next ? URL.createObjectURL(next) : null);
    setError(null);
  }

  function fileProblem(): string | null {
    if (!file) return "Choose an audio file first.";
    if (file.size > MAX_FILE_BYTES) return "That file is larger than 50 MB. Try a shorter recording.";
    if (!ALLOWED_FILE_MIMES.has(baseMime(file.type))) {
      return "That file type isn't supported. Try WebM, MP4/M4A, MP3, WAV, OGG or FLAC.";
    }
    return null;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const problem = mode === "upload" ? fileProblem() : null;
    if (problem) {
      setError(problem);
      return;
    }
    if (!formValid) {
      setError("Add the dish name, the cook's name, a recording, and confirm permission first.");
      return;
    }
    try {
      if (!createdSlugRef.current) {
        setStage("Uploading her voice…");
        const created = await apiFetch<{ slug: string }>("/api/recipes", {
          method: "POST",
          body: JSON.stringify({ title: title.trim(), cookName: cookName.trim(), consent: true }),
        });
        createdSlugRef.current = created.slug;
      }
      const slug = createdSlugRef.current;
      const mimeType = mode === "record" ? recording!.mimeType : baseMime(file!.type);
      const upload = await apiFetch<{ uploadUrl: string; headers: Record<string, string> }>(
        `/api/recipes/${slug}/upload-url`,
        { method: "POST", body: JSON.stringify({ mimeType }) },
      );
      setStage("Uploading her voice…");
      const putRes = await fetch(upload.uploadUrl, {
        method: "PUT",
        headers: upload.headers,
        body: mode === "record" ? recording!.blob : file!,
      });
      if (!putRes.ok) throw new Error("upload_failed");
      setStage("Listening to the recording…");
      await apiFetch(`/api/recipes/${slug}/process`, { method: "POST", body: "{}" });
      router.push(`/r/${slug}`);
      router.refresh();
    } catch (err) {
      setStage(null);
      setError(
        err instanceof Error && err.message === "upload_failed"
          ? "That upload didn't finish. Check your connection and try again — your recording is still here."
          : messageForApiError(err),
      );
    }
  }

  const tabStyle = (active: boolean) => ({
    background: "none",
    border: 0,
    borderBottom: active ? "3px solid var(--tomato)" : "3px solid transparent",
    font: "inherit" as const,
    fontWeight: 600,
    minHeight: 44,
    cursor: "pointer",
    color: active ? "var(--ink)" : "var(--ink-soft)",
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="card" style={{ padding: 28 }}>
        <h2 className="display" style={{ fontSize: 26, margin: "0 0 16px" }}>
          The dish
        </h2>
        <div className="field" style={{ marginBottom: 16 }}>
          <label htmlFor="dish-name">Dish name</label>
          <input
            id="dish-name"
            type="text"
            maxLength={80}
            placeholder="Rosa's Sunday Sauce"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="cook-name">Cook’s name</label>
          <input
            id="cook-name"
            type="text"
            maxLength={60}
            placeholder="Rosa"
            value={cookName}
            onChange={(e) => setCookName(e.target.value)}
            required
          />
          <p className="field-help">
            This is how she’ll be credited in the recipe and when the app answers.
          </p>
        </div>

        <h2 className="display" style={{ fontSize: 26, margin: "28px 0 8px" }}>
          Her voice
        </h2>
        <div role="tablist" aria-label="Recording source" style={{ display: "flex", gap: 24, borderBottom: "1px solid var(--line)" }}>
          <button type="button" role="tab" aria-selected={mode === "record"} style={tabStyle(mode === "record")} onClick={() => setMode("record")}>
            Record now
          </button>
          <button type="button" role="tab" aria-selected={mode === "upload"} style={tabStyle(mode === "upload")} onClick={() => setMode("upload")}>
            Upload a file
          </button>
        </div>

        <div style={{ marginTop: 20 }}>
          {mode === "record" ? (
            <AudioRecorder
              onChange={setRecording}
              onUnsupported={() => setMode("upload")}
            />
          ) : (
            <div>
              <label className="btn btn-ghost" htmlFor="audio-file" style={{ cursor: "pointer" }}>
                Choose audio file
              </label>
              <input
                id="audio-file"
                type="file"
                accept="audio/webm,audio/mp4,audio/m4a,audio/mpeg,audio/wav,audio/x-wav,audio/ogg,audio/flac,audio/x-flac"
                className="sr-only"
                onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
              />
              <p className="field-help">
                WebM, MP4/M4A, MP3, WAV, OGG, FLAC · up to 50 MB
              </p>
              {file ? (
                <div style={{ marginTop: 12 }}>
                  <p style={{ margin: "0 0 8px", fontWeight: 600 }}>
                    {file.name}{" "}
                    <span className="mono" style={{ color: "var(--ink-soft)", fontWeight: 400 }}>
                      {(file.size / 1024 / 1024).toFixed(1)} MB
                    </span>
                  </p>
                  {fileUrl ? (
                    <audio controls src={fileUrl} style={{ width: "100%", maxWidth: 480 }} aria-label="Uploaded file preview" />
                  ) : null}
                </div>
              ) : null}
            </div>
          )}
        </div>

        <div style={{ marginTop: 28 }}>
          <label style={{ display: "flex", gap: 12, alignItems: "flex-start", cursor: "pointer", fontSize: 15 }}>
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              style={{ width: 20, height: 20, marginTop: 2, accentColor: "var(--tomato)" }}
            />
            <span>
              I have {cookName.trim() ? `${cookName.trim()}’s` : "the cook’s"} permission to record
              this and use her voice in our family recipe.
            </span>
          </label>
          <p className="field-help">
            Her recording stays private to your account. In the public demo, only recordings made
            specifically for the demo are shown.
          </p>
        </div>

        {error ? (
          <p
            role="alert"
            style={{
              background: "var(--tomato-wash)",
              border: "1px solid var(--tomato)",
              borderRadius: "var(--radius-md)",
              padding: "12px 16px",
              color: "var(--danger)",
              fontWeight: 500,
              marginTop: 20,
            }}
          >
            {error}
          </p>
        ) : null}

        <div style={{ marginTop: 24 }}>
          <button type="submit" className="btn btn-primary" disabled={submitting || !formValid} style={{ minHeight: 52 }}>
            {stage ?? "Transcribe her recipe"}
          </button>
        </div>
      </div>
      <p className="field-help" style={{ marginTop: 16 }}>
        We use Amazon Transcribe to write down her words and Nebius TokenFactory embeddings to find the right
        passage. We never generate her voice or invent what she said.
      </p>
    </form>
  );
}
