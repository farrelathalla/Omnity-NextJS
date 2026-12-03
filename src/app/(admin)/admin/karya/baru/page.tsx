import type { Metadata } from "next";
import Link from "next/link";
import { HtmlWorkForm } from "@/components/admin/html-work-form";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Unggah karya" };

export default async function NewHtmlWorkPage() {
  await requireAdmin("/admin/karya/baru");
  return (
    <div className="max-w-6xl">
      <Link href="/admin/karya" className="text-sm text-muted hover:text-ink">
        &larr; Semua karya
      </Link>
      <h1 className="mb-8 mt-3 font-serif text-4xl tracking-tight">Unggah karya</h1>
      <HtmlWorkForm
        initial={{ name: "", slug: "", category: "", type: "", year: "", summary: "", url: "", status: "published" }}
      />
    </div>
  );
}
