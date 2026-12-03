"use client";

import { useState } from "react";
import type { MediaAsset } from "@/lib/media";

type Props = {
  onUploaded: (url: string, asset?: MediaAsset) => void;
  multiple?: boolean;
  allowPdf?: boolean;
};

type SignatureResponse = {
  timestamp: number;
  signature: string;
  cloudName: string;
  apiKey: string;
  folder: string;
  resourceType: "image" | "raw";
};

type CloudinaryResponse = {
  secure_url?: string;
  public_id?: string;
  resource_type?: "image" | "raw";
  format?: string;
  bytes?: number;
  error?: { message?: string };
};

const supportedImageTypes = new Set([
  "image/avif",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function uploadToCloudinary(
  url: string,
  formData: FormData,
  onProgress: (progress: number) => void,
): Promise<CloudinaryResponse> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", url);
    request.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    });
    request.addEventListener("error", () => reject(new Error("The upload connection failed.")));
    request.addEventListener("load", () => {
      let response: CloudinaryResponse;
      try {
        response = JSON.parse(request.responseText) as CloudinaryResponse;
      } catch {
        reject(new Error("Cloudinary returned an unreadable response."));
        return;
      }
      if (request.status < 200 || request.status >= 300 || !response.secure_url) {
        reject(new Error(response.error?.message ?? "Cloudinary could not upload this file."));
        return;
      }
      resolve(response);
    });
    request.send(formData);
  });
}

export default function ImageUpload({ onUploaded, multiple = false, allowPdf = false }: Props) {
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function upload(files: File[]) {
    const selected = multiple ? files : files.slice(0, 1);
    if (!selected.length) return;
    if (selected.length > 20) {
      setError("Upload up to 20 files at once.");
      return;
    }

    const invalidFile = selected.find((file) => {
      const isImage = supportedImageTypes.has(file.type);
      const isPdf = allowPdf && (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"));
      return !isImage && !isPdf;
    });
    if (invalidFile) {
      setError(`${invalidFile.name} is not a supported ${allowPdf ? "image or PDF" : "image"} file.`);
      setNotice("");
      return;
    }
    const oversizedFile = selected.find((file) => file.size > (
      allowPdf && (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"))
        ? 25 * 1024 * 1024
        : 10 * 1024 * 1024
    ));
    if (oversizedFile) {
      setError(`${oversizedFile.name} exceeds the upload size limit.`);
      setNotice("");
      return;
    }

    setSelectedFiles(selected);
    setBusy(true);
    setProgress(0);
    setError("");
    setNotice("");
    let uploadedCount = 0;
    try {
      for (let index = 0; index < selected.length; index += 1) {
        const file = selected[index];
        const resourceType = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf") ? "raw" : "image";
        const signatureResponse = await fetch("/api/admin/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resourceType }),
        });
        const signatureData = await signatureResponse.json() as Partial<SignatureResponse> & { error?: string };
        if (!signatureResponse.ok) throw new Error(signatureData.error ?? "Could not prepare the upload.");
        if (!signatureData.cloudName || !signatureData.apiKey || !signatureData.signature || !signatureData.timestamp || !signatureData.folder || signatureData.resourceType !== resourceType) {
          throw new Error("The secure upload response is incomplete.");
        }

        const formData = new FormData();
        formData.set("file", file);
        formData.set("api_key", signatureData.apiKey);
        formData.set("timestamp", String(signatureData.timestamp));
        formData.set("signature", signatureData.signature);
        formData.set("folder", signatureData.folder);
        const uploadResponse = await uploadToCloudinary(
          `https://api.cloudinary.com/v1_1/${signatureData.cloudName}/${resourceType}/upload`,
          formData,
          (fileProgress) => setProgress(Math.round(((index + fileProgress / 100) / selected.length) * 100)),
        );
        if (!uploadResponse.secure_url || !uploadResponse.public_id || !uploadResponse.format || !uploadResponse.bytes || uploadResponse.resource_type !== resourceType) {
          throw new Error("Cloudinary returned incomplete file details.");
        }

        const registrationResponse = await fetch("/api/admin/media", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            publicId: uploadResponse.public_id,
            url: uploadResponse.secure_url,
            resourceType,
            format: uploadResponse.format,
            bytes: uploadResponse.bytes,
            originalFilename: file.name,
          }),
        });
        const registrationData = await registrationResponse.json() as MediaAsset & { error?: string };
        if (!registrationResponse.ok) {
          throw new Error(registrationData.error ?? "The upload succeeded but could not be added to the media library.");
        }
        onUploaded(registrationData.url, registrationData);
        uploadedCount += 1;
      }
      setProgress(100);
      setNotice(`${uploadedCount} file${uploadedCount === 1 ? "" : "s"} uploaded and added to the media library.`);
      setSelectedFiles([]);
    } catch (uploadError) {
      const message = uploadError instanceof Error ? uploadError.message : "The file could not be uploaded.";
      setError(uploadedCount
        ? `${message} ${uploadedCount} file${uploadedCount === 1 ? "" : "s"} uploaded before the error and were added to the form.`
        : message);
    } finally {
      setBusy(false);
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (!busy) void upload(Array.from(event.dataTransfer.files));
  }

  return (
    <div className="grid gap-2">
      <div
        onDragOver={(event) => { event.preventDefault(); if (!busy) setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`grid gap-2 rounded border border-dashed p-3 transition-colors ${dragging ? "border-[var(--maroon)] bg-[var(--ivory)]" : "border-black/20"}`}
      >
        <p className="text-sm text-black/65">Drag and drop {allowPdf ? "images or PDFs" : "images"} here, or browse.</p>
        <label className="inline-flex min-h-10 w-fit cursor-pointer items-center rounded border border-[var(--maroon)] px-3 text-sm font-medium text-[var(--maroon)] hover:bg-[var(--ivory)]">
          {busy ? "Uploading..." : multiple ? "Browse files" : allowPdf ? "Browse image or PDF" : "Browse image"}
          <input
            type="file"
            accept={allowPdf ? "image/avif,image/gif,image/jpeg,image/png,image/webp,.pdf,application/pdf" : "image/avif,image/gif,image/jpeg,image/png,image/webp"}
            multiple={multiple}
            disabled={busy}
            className="sr-only"
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = "";
              if (files.length) void upload(files);
            }}
          />
        </label>
      </div>
      {selectedFiles.length > 0 && (
        <ul className="grid gap-1 text-xs text-black/65">
          {selectedFiles.map((file) => <li key={`${file.name}-${file.lastModified}`}>{file.name} · {(file.size / (1024 * 1024)).toFixed(1)} MB</li>)}
        </ul>
      )}
      {busy && (
        <div className="grid gap-1" role="status" aria-live="polite">
          <progress className="h-2 w-full accent-[var(--maroon)]" max={100} value={progress} aria-label="Upload progress" />
          <span className="text-xs text-black/60">Uploading {progress}%</span>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
      {notice && <p role="status" className="text-xs text-green-800">{notice}</p>}
    </div>
  );
}
