import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { htmlWorks, type HtmlWork } from "@/db/schema";
import type { WorkCard } from "@/content/works";

/** Where the uploaded page is served (sandboxed). `v` busts caches after a replacement. */
export const htmlWorkSrc = (w: Pick<HtmlWork, "id" | "updatedAt">) =>
  `/karya-html/${w.id}?v=${w.updatedAt.getTime().toString(36)}`;

export const htmlWorkHost = (w: Pick<HtmlWork, "url" | "name">) => {
  if (w.url) {
    try {
      return new URL(w.url).host;
    } catch {
      /* fall through */
    }
  }
  return w.name;
};

export function htmlWorkCard(w: HtmlWork): WorkCard {
  return {
    slug: w.slug,
    name: w.name,
    category: w.category,
    type: w.type,
    year: w.year ?? undefined,
    summary: w.summary,
    badge: "html",
    cover: w.coverPath
      ? { src: `/uploads/${w.coverPath}`, width: 1600, height: 1000, alt: `${w.name}: tampilan halaman` }
      : null,
    preview: htmlWorkSrc(w),
    cta: "Lihat halamannya",
  };
}

/** Published uploads, newest first. Never throws: no DB (e.g. during the build) means none. */
export async function getPublishedHtmlWorks(): Promise<HtmlWork[]> {
  try {
    return await db()
      .select()
      .from(htmlWorks)
      .where(eq(htmlWorks.status, "published"))
      .orderBy(desc(htmlWorks.createdAt));
  } catch (err) {
    console.error("[html-works] list failed:", err instanceof Error ? err.message : err);
    return [];
  }
}

export async function getPublishedHtmlWorkBySlug(slug: string): Promise<HtmlWork | null> {
  try {
    const [row] = await db()
      .select()
      .from(htmlWorks)
      .where(and(eq(htmlWorks.slug, slug), eq(htmlWorks.status, "published")))
      .limit(1);
    return row ?? null;
  } catch (err) {
    console.error("[html-works] get failed:", err instanceof Error ? err.message : err);
    return null;
  }
}

export async function getHtmlWorkById(id: string): Promise<HtmlWork | null> {
  if (!/^[a-f0-9]{16}$/.test(id)) return null;
  const [row] = await db().select().from(htmlWorks).where(eq(htmlWorks.id, id)).limit(1);
  return row ?? null;
}

export async function listAdminHtmlWorks() {
  return db().select().from(htmlWorks).orderBy(desc(htmlWorks.updatedAt));
}
