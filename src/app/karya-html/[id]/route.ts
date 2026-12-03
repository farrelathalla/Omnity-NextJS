import { getCurrentUser } from "@/lib/auth";
import { getHtmlWorkById } from "@/lib/html-works";
import { readStored } from "@/lib/storage";

/**
 * Serves an uploaded portfolio page (Admin > Karya). The CSP `sandbox` (without
 * allow-same-origin) gives the document an opaque origin, even when opened directly
 * in a tab: its scripts run, but cannot read cookies or call omnity.co.id as the visitor.
 * Drafts are visible to admins only (for the preview in the admin).
 */
export async function GET(_req: Request, ctx: RouteContext<"/karya-html/[id]">) {
  const { id } = await ctx.params;
  let work;
  try {
    work = await getHtmlWorkById(id);
  } catch {
    return new Response("Not found", { status: 404 });
  }
  if (!work) return new Response("Not found", { status: 404 });

  const isDraft = work.status !== "published";
  if (isDraft) {
    const user = await getCurrentUser();
    if (user?.role !== "admin") return new Response("Not found", { status: 404 });
  }

  const file = await readStored(work.htmlPath);
  if (!file) return new Response("Not found", { status: 404 });

  // Let a page that declares its own charset keep it; otherwise assume UTF-8.
  const declaresCharset = /<meta[^>]+charset/i.test(file.subarray(0, 4096).toString("latin1"));

  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": declaresCharset ? "text/html" : "text/html; charset=utf-8",
      "Content-Security-Policy":
        "sandbox allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads; frame-ancestors 'self'",
      "Cache-Control": isDraft ? "private, no-store" : "public, max-age=300",
      "X-Robots-Tag": "noindex",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
