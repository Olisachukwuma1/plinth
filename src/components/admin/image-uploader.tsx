"use client";

import { ImagePlus, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { UPLOAD_CONTENT_TYPES, UPLOAD_MAX_BYTES } from "@/lib/upload-constants";

interface SignResponse {
  apiKey: string;
  uploadUrl: string;
  params: Record<string, string | number>;
  signature: string;
}

type Pending = { id: string; name: string; preview: string; error?: string };

const ALLOWED = new Set<string>(UPLOAD_CONTENT_TYPES);

/** Asks the server for a signature (admin only), then uploads the file straight to Cloudinary. */
async function uploadOne(file: File): Promise<string> {
  const signRes = await fetch("/api/admin/uploads/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contentType: file.type, size: file.size }),
  });
  if (!signRes.ok) {
    const data = (await signRes.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "Could not start the upload");
  }
  const sign = (await signRes.json()) as SignResponse;

  const form = new FormData();
  form.set("file", file);
  form.set("api_key", sign.apiKey);
  form.set("signature", sign.signature);
  for (const [key, value] of Object.entries(sign.params)) form.set(key, String(value));

  const res = await fetch(sign.uploadUrl, { method: "POST", body: form });
  const data = (await res.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } };
  if (!res.ok || !data.secure_url) throw new Error(data.error?.message ?? "Upload failed");
  return data.secure_url;
}

export function ImageUploader({ urls, max, onAdd, onRemove }: {
  urls: string[];
  max: number;
  onAdd: (url: string) => void;
  onRemove: (url: string) => void;
}) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const used = urls.length + pending.filter((p) => !p.error).length;

  async function handleFiles(list: FileList | null) {
    if (!list) return;
    setMessage(null);
    const files = [...list];
    if (input.current) input.current.value = "";

    const room = Math.max(0, max - used);
    if (files.length > room) setMessage(`You can have at most ${max} images. ${room} more can be added.`);

    for (const file of files.slice(0, room)) {
      if (!ALLOWED.has(file.type)) { setMessage(`${file.name}: only JPEG, PNG and WebP are allowed.`); continue; }
      if (file.size > UPLOAD_MAX_BYTES) { setMessage(`${file.name}: images must be 5 MB or smaller.`); continue; }

      const id = crypto.randomUUID();
      const preview = URL.createObjectURL(file);
      setPending((p) => [...p, { id, name: file.name, preview }]);
      try {
        onAdd(await uploadOne(file));
        setPending((p) => p.filter((x) => x.id !== id));
        URL.revokeObjectURL(preview);
      } catch (err) {
        const text = err instanceof Error ? err.message : "Upload failed";
        setPending((p) => p.map((x) => (x.id === id ? { ...x, error: text } : x)));
      }
    }
  }

  const dropPending = (id: string) => setPending((p) => p.filter((x) => x.id !== id));

  return <div className="gdx-field">
    <label htmlFor={inputId}>Upload images</label>
    <div className="gdx-thumbs">
      {urls.filter((u) => u.startsWith("https://")).map((url) => (
        <div className="gdx-thumb" key={url}>
          {/* eslint-disable-next-line @next/next/no-img-element -- small admin preview */}
          <img src={url} alt="" />
          <button type="button" aria-label="Remove image" onClick={() => onRemove(url)}><X aria-hidden="true" /></button>
        </div>
      ))}
      {pending.map((p) => (
        <div className="gdx-thumb" key={p.id} data-state={p.error ? "error" : "uploading"} title={p.error}>
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
          <img src={p.preview} alt="" />
          {p.error ? <button type="button" aria-label={`Dismiss ${p.name}`} onClick={() => dropPending(p.id)}><X aria-hidden="true" /></button> : <span className="gdx-thumb-note">Uploading...</span>}
        </div>
      ))}
      {used < max && (
        <label className="gdx-add" htmlFor={inputId}><ImagePlus aria-hidden="true" /><span>Add</span></label>
      )}
    </div>
    <input ref={input} id={inputId} className="gd-sr" type="file" accept={UPLOAD_CONTENT_TYPES.join(",")} multiple
      onChange={(e) => void handleFiles(e.target.files)} />
    <span className="gdx-hint">Up to {max} images. JPEG, PNG or WebP, 5 MB each. Uploaded straight to Cloudinary.</span>
    {message && <span className="gdx-error" role="alert">{message}</span>}
    {pending.some((p) => p.error) && <span className="gdx-error" role="alert">{pending.find((p) => p.error)?.error}</span>}
  </div>;
}
