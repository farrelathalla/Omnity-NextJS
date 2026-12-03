"use server";

import { randomBytes } from "node:crypto";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { htmlWorks, uploads } from "@/db/schema";
import { workBySlug, workTypes } from "@/content/works";
import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/slug";
import { removeStored, saveHtml, saveImage, UploadError } from "@/lib/storage";

export type SaveHtmlWorkState = {
  message?: string;
  errors?: Partial<Record<"name" | "slug" | "category" | "type" | "year" | "summary" | "url" | "html" | "cover", string>>;
};

const schema = z.object({
  id: z.string().regex(/^[a-f0-9]{16}$/).optional(),
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(160, "Nama maksimal 160 karakter"),
  slug: z.string().trim().max(120).optional(),
  category: z.string().trim().min(2, "Isi kategori, mis. Pendidikan").max(80, "Kategori maksimal 80 karakter"),
  type: z.enum(workTypes, { message: "Pilih jenis karya" }),
  year: z
    .string()
    .trim()
    .regex(/^(19|20)\d{2}$/, "Tahun 4 digit, mis. 2026")
    .optional()
    .or(z.literal("")),
  summary: z.string().trim().min(20, "Ringkasan minimal 20 karakter").max(600, "Ringkasan maksimal 600 karakter"),
  url: z
    .string()
    .trim()
    .max(400)
    .regex(/^https?:\/\/[^\s]+$/i, "Link harus diawali http:// atau https://")
    .optional()
    .or(z.literal("")),
  status: z.enum(["draft", "published"]),
  removeCover: z.literal("1").optional(),
});

const fileOf = (v: FormDataEntryValue | null) => (v instanceof File && v.size > 0 ? v : null);

/** Unique among uploads AND the hand-made works in src/content/works.ts (same URL space). */
async function uniqueSlug(base: string, excludeId?: string) {
  const root = base || "karya";
  for (let n = 1; n < 200; n++) {
    const candidate = n === 1 ? root : `${root}-${n}`;
    if (workBySlug(candidate)) continue;
    const [hit] = await db()
      .select({ id: htmlWorks.id })
      .from(htmlWorks)
      .where(excludeId ? and(eq(htmlWorks.slug, candidate), ne(htmlWorks.id, excludeId)) : eq(htmlWorks.slug, candidate))
      .limit(1);
    if (!hit) return candidate;
  }
  return `${root}-${Date.now()}`;
}

async function dropCover(rel: string | null) {
  if (!rel) return;
  await removeStored(rel);
  await db().delete(uploads).where(eq(uploads.path, rel));
}

function revalidateWork(...slugs: (string | undefined)[]) {
  revalidatePath("/karya");
  for (const s of new Set(slugs)) if (s) revalidatePath(`/karya/${s}`);
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin/karya");
}

export async function saveHtmlWork(_prev: SaveHtmlWorkState, formData: FormData): Promise<SaveHtmlWorkState> {
  const admin = await requireAdmin("/admin/karya");

  const parsed = schema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    slug: formData.get("slug") || undefined,
    category: formData.get("category"),
    type: formData.get("type"),
    year: formData.get("year") || "",
    summary: formData.get("summary"),
    url: formData.get("url") || "",
    status: formData.get("status"),
    removeCover: formData.get("removeCover") || undefined,
  });
  if (!parsed.success) {
    const errors: NonNullable<SaveHtmlWorkState["errors"]> = {};
    for (const i of parsed.error.issues) {
      const k = i.path[0] as keyof NonNullable<SaveHtmlWorkState["errors"]>;
      if (k && !errors[k]) errors[k] = i.message;
    }
    return { message: "Periksa kembali isian yang ditandai.", errors };
  }
  const v = parsed.data;

  const existing = v.id
    ? (await db().select().from(htmlWorks).where(eq(htmlWorks.id, v.id)).limit(1))[0]
    : undefined;
  if (v.id && !existing) return { message: "Karya tidak ditemukan." };

  const htmlFile = fileOf(formData.get("html"));
  const coverFile = fileOf(formData.get("cover"));
  if (!existing && !htmlFile) {
    return { message: "Pilih file HTML untuk diunggah.", errors: { html: "File HTML wajib diisi." } };
  }

  // Save files first; on any validation error nothing in the DB has changed yet.
  let html: { path: string; size: number } | null = null;
  let cover: { path: string } | null = null;
  try {
    if (htmlFile) html = await saveHtml({ buffer: Buffer.from(await htmlFile.arrayBuffer()), originalName: htmlFile.name });
  } catch (err) {
    if (err instanceof UploadError) return { message: err.message, errors: { html: err.message } };
    throw err;
  }
  try {
    if (coverFile) {
      cover = await saveImage({
        buffer: Buffer.from(await coverFile.arrayBuffer()),
        kind: "karya-cover",
        ownerId: admin.id,
        maxWidth: 1600,
        originalName: coverFile.name,
      });
    }
  } catch (err) {
    if (html) await removeStored(html.path);
    if (err instanceof UploadError) return { message: err.message, errors: { cover: err.message } };
    throw err;
  }

  const slug = await uniqueSlug(slugify(v.slug || v.name), existing?.id);
  const values = {
    slug,
    name: v.name,
    category: v.category,
    type: v.type,
    year: v.year || null,
    summary: v.summary,
    url: v.url || null,
    status: v.status,
    ...(html ? { htmlPath: html.path, htmlSize: html.size, originalName: htmlFile!.name.slice(0, 160) } : {}),
    ...(cover ? { coverPath: cover.path } : v.removeCover ? { coverPath: null } : {}),
  };

  let id = existing?.id;
  if (existing) {
    await db().update(htmlWorks).set(values).where(eq(htmlWorks.id, existing.id));
    if (html) await removeStored(existing.htmlPath);
    if (cover || v.removeCover) await dropCover(existing.coverPath);
  } else {
    id = randomBytes(8).toString("hex");
    await db().insert(htmlWorks).values({
      ...values,
      id,
      htmlPath: html!.path,
      htmlSize: html!.size,
      originalName: htmlFile!.name.slice(0, 160),
      createdBy: admin.id,
    });
  }

  revalidateWork(slug, existing?.slug);
  redirect(`/admin/karya/${id}?disimpan=${v.status}`);
}

export async function deleteHtmlWork(formData: FormData) {
  await requireAdmin("/admin/karya");
  const id = String(formData.get("id") ?? "");
  if (!/^[a-f0-9]{16}$/.test(id)) redirect("/admin/karya");
  const [row] = await db().select().from(htmlWorks).where(eq(htmlWorks.id, id)).limit(1);
  if (row) {
    await db().delete(htmlWorks).where(eq(htmlWorks.id, id));
    await removeStored(row.htmlPath);
    await dropCover(row.coverPath);
    revalidateWork(row.slug);
  }
  redirect("/admin/karya?dihapus=1");
}
