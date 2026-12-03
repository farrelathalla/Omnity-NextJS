import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { db } from "@/db";
import { uploads } from "@/db/schema";

/**
 * Upload root. In production keep it OUTSIDE the app folder (UPLOAD_DIR) so a
 * deploy that replaces the app never deletes uploads.
 */
export const uploadRoot = () => path.resolve(process.env.UPLOAD_DIR ?? "storage/uploads");

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED = new Set(["jpeg", "png", "webp", "gif", "avif"]);

export class UploadError extends Error {}

/**
 * Validates the file by decoding it (not by trusting the extension or MIME),
 * re-encodes to WebP, strips metadata, and records it. `crop169` makes a 16:9 cover.
 */
export async function saveImage(opts: {
  buffer: Buffer;
  kind: string;
  ownerId: number;
  crop169?: boolean;
  /** max output width (default 1600); mockups use more */
  maxWidth?: number;
  /** private files live under UPLOAD_DIR/private and are never served by /uploads/* */
  visibility?: "public" | "private";
  projectId?: string;
  originalName?: string;
}) {
  if (opts.buffer.length > MAX_UPLOAD_BYTES) {
    throw new UploadError("Ukuran file maksimal 8 MB.");
  }
  let meta;
  try {
    meta = await sharp(opts.buffer).metadata();
  } catch {
    throw new UploadError("File bukan gambar yang valid.");
  }
  if (!meta.format || !ALLOWED.has(meta.format)) {
    throw new UploadError("Format gambar harus JPG, PNG, WebP, GIF, atau AVIF.");
  }
  if ((meta.width ?? 0) > 12000 || (meta.height ?? 0) > 12000) {
    throw new UploadError("Dimensi gambar terlalu besar.");
  }

  let pipeline = sharp(opts.buffer, { limitInputPixels: 100_000_000 }).rotate();
  pipeline = opts.crop169
    ? pipeline.resize(1600, 900, { fit: "cover", position: "attention" })
    : pipeline.resize({ width: opts.maxWidth ?? 1600, withoutEnlargement: true });
  const out = await pipeline.webp({ quality: 82 }).toBuffer();

  const now = new Date();
  const isPrivate = opts.visibility === "private";
  const rel = `${isPrivate ? "private/" : ""}${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomBytes(9).toString("hex")}.webp`;
  const abs = path.join(uploadRoot(), rel);
  await mkdir(path.dirname(abs), { recursive: true });
  await writeFile(abs, out);

  const id = randomBytes(16).toString("hex");
  await db().insert(uploads).values({
    id,
    kind: opts.kind,
    path: rel,
    mime: "image/webp",
    size: out.length,
    ownerId: opts.ownerId,
    visibility: isPrivate ? "private" : "public",
    projectId: opts.projectId ?? null,
    originalName: opts.originalName?.slice(0, 160) ?? null,
  });
  return { id, path: rel, url: isPrivate ? `/api/files/${id}` : `/uploads/${rel}` };
}

/** Reads a stored file, refusing anything outside the upload root. */
export async function readStored(rel: string) {
  const root = uploadRoot();
  const abs = path.resolve(root, rel);
  if (!abs.startsWith(root + path.sep)) return null;
  try {
    return await readFile(abs);
  } catch {
    return null;
  }
}

/** Deletes a stored file from disk (best effort; the DB row is removed by the caller). */
export async function removeStored(rel: string) {
  const root = uploadRoot();
  const abs = path.resolve(root, rel);
  if (!abs.startsWith(root + path.sep)) return;
  await unlink(abs).catch(() => {});
}

export const MAX_PDF_BYTES = 15 * 1024 * 1024;

/** Stores a PDF privately. Validated by its signature, not by its name; never served from /uploads. */
export async function savePdf(opts: {
  buffer: Buffer;
  kind: string;
  ownerId: number;
  projectId?: string;
  originalName?: string;
}) {
  if (opts.buffer.length > MAX_PDF_BYTES) throw new UploadError("Ukuran PDF maksimal 15 MB.");
  if (opts.buffer.subarray(0, 5).toString("latin1") !== "%PDF-") throw new UploadError("File bukan PDF yang valid.");

  const now = new Date();
  const rel = `private/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomBytes(9).toString("hex")}.pdf`;
  const abs = path.join(uploadRoot(), rel);
  await mkdir(path.dirname(abs), { recursive: true });
  await writeFile(abs, opts.buffer);

  const id = randomBytes(16).toString("hex");
  await db().insert(uploads).values({
    id,
    kind: opts.kind,
    path: rel,
    mime: "application/pdf",
    size: opts.buffer.length,
    ownerId: opts.ownerId,
    visibility: "private",
    projectId: opts.projectId ?? null,
    originalName: opts.originalName?.slice(0, 160) ?? null,
  });
  return { id, path: rel, url: `/api/files/${id}` };
}

export const MAX_HTML_BYTES = 10 * 1024 * 1024;

/**
 * Stores an uploaded portfolio page (Admin > Karya) privately. It is served only by
 * /karya-html/<id> under a CSP sandbox, never from /uploads. Returns the relative path.
 */
export async function saveHtml(opts: { buffer: Buffer; originalName: string }) {
  const name = opts.originalName.toLowerCase();
  if (!name.endsWith(".html") && !name.endsWith(".htm")) {
    throw new UploadError("File harus berekstensi .html atau .htm.");
  }
  if (opts.buffer.length === 0) throw new UploadError("File HTML kosong.");
  if (opts.buffer.length > MAX_HTML_BYTES) throw new UploadError("Ukuran file HTML maksimal 10 MB.");
  // A text file has no NUL bytes; this rejects images or archives renamed to .html.
  if (opts.buffer.subarray(0, 8192).includes(0)) throw new UploadError("File bukan HTML yang valid.");
  const head = opts.buffer.subarray(0, 64 * 1024).toString("utf8");
  if (!/<(!doctype\s+html|html|head|body|main|div|section|style|script)\b/i.test(head)) {
    throw new UploadError("Isi file tidak terlihat seperti halaman HTML.");
  }

  const rel = `private/karya/${randomBytes(12).toString("hex")}.html`;
  const abs = path.join(uploadRoot(), rel);
  await mkdir(path.dirname(abs), { recursive: true });
  await writeFile(abs, opts.buffer);
  return { path: rel, size: opts.buffer.length };
}
