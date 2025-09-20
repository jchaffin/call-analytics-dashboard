"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";

export type TranscriptData = {
  call_id: string;
  transcript_text: string;
  metadata?: {
    brand?: string;
  };
  filename?: string;
  analysis?: any; // optional: populated when backend returns full analysis for uploaded files
};

type UploadTranscriptProps = {
  onUpload: (data: TranscriptData) => void;
  brand?: string;
};

export default function UploadTranscript({ onUpload, brand = "Nike" }: UploadTranscriptProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;

      setUploading(true);
      setError(null);

      try {
        // Create FormData to upload the actual file
        const formData = new FormData();
        formData.append('file', file);
        formData.append('brand', brand);

        // Upload the file directly
        const response = await fetch('/api/analyze/file', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
          try {
            const errorData = await response.json();
            errorMessage = errorData.detail || errorData.error || errorMessage;
          } catch {
            // If response is not JSON, use the status text
            const errorText = await response.text();
            if (errorText) {
              errorMessage = errorText.substring(0, 200); // Truncate long error messages
            }
          }
          throw new Error(errorMessage);
        }

        const analysis = await response.json();

        // Pass the full analysis back to the parent so the dashboard can render immediately
        onUpload({
          call_id: analysis.call_id,
          transcript_text: '', // Not needed since file was uploaded
          metadata: { brand },
          filename: file.name,
          analysis,
        });

      } catch (err) {
        console.error("Upload error:", err);
        setError("Failed to upload and analyze transcript file.");
      } finally {
        setUploading(false);
      }
    },
    [onUpload, brand]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "text/plain": [".txt"],
      "application/json": [".json"],
    },
    multiple: false,
  });

  return (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-5">
      <h3 className="font-semibold mb-3 text-[var(--foreground)]">Upload Call Transcript</h3>

      <div
        {...getRootProps()}
        className={`rounded-lg p-6 text-center cursor-pointer transition-colors border-2 border-dashed ${
          isDragActive
            ? "border-[var(--primary)] bg-[var(--primary-50)]"
            : "border-[var(--border)] hover:border-[var(--primary)]/50"
        }`}
      >
        <input {...getInputProps()} />
        {uploading ? (
          <div className="text-sm text-[var(--muted-foreground)]">
            <div className="animate-spin inline-block w-4 h-4 border-2 border-[var(--border)] border-t-[var(--primary)] rounded-full mr-2"></div>
            Processing transcript...
          </div>
        ) : isDragActive ? (
          <p className="text-sm text-[var(--primary)]">Drop the transcript file here...</p>
        ) : (
          <div>
            <p className="text-sm text-[var(--muted-foreground)] mb-2">
              Drag and drop a transcript file here, or click to select
            </p>
            <p className="text-xs text-[var(--muted-foreground)]">
              Supports .txt (plain text) or .json files
            </p>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}

// Sequential call ID generator with descriptive format
function getNextCallId(): string {
  const key = 'flip-call-counter';
  const current = parseInt(localStorage.getItem(key) || '0', 10);
  const next = current + 1;
  localStorage.setItem(key, next.toString());
  // Format as call_001, call_002, etc.
  return `call_${next.toString().padStart(3, '0')}`;
}

