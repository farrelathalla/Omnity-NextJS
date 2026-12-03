import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HtmlWorkForm } from "@/components/admin/html-work-form";
import { HtmlStage } from "@/components/work/html-stage";
import { requireAdmin } from "@/lib/auth";
import { getHtmlWorkById, htmlWorkHost, htmlWorkSrc } from "@/lib/html-works";

export const metadata: Metadata = { title: "Edit karya" };
export const dynamic = "force-dynamic";

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function EditHtmlWorkPage({ params, searchParams }: PageProps<"/admin/karya/[id]">) {
  const { id } = await params;
  await requireAdmin(`/admin/karya/${id}`);
  const w = await getHtmlWorkById(id);
  if (!w) notFound();
  const saved = first((await searchParams).disimpan);

  return (
    <div className="max-w-6xl">
      <Link href="/admin/karya" className="text-sm text-muted hover:text-ink">
        &larr; Semua karya
      </Link>
      <h1 className="mb-6 mt-3 font-serif text-4xl tracking-tight">Edit karya</h1>
      {saved ? (
        <p role="status" className="mb-6 rounded-xl bg-leaf-50 px-4 py-3 text-sm text-leaf">
          {saved === "published" ? (
            <>
              Tersimpan dan tampil di halaman Karya.{" "}
              <Link href={`/karya/${w.slug}`} target="_blank" className="font-semibold underline">
                Lihat di situs
              </Link>
            </>
          ) : (
            "Draf tersimpan. Belum tampil di situs."
          )}
        </p>
      ) : null}
      <HtmlWorkForm
        key={`${w.id}-${w.updatedAt.getTime()}`}
        initial={{
          id: w.id,
          name: w.name,
          slug: w.slug,
          category: w.category,
          type: w.type,
          year: w.year ?? "",
          summary: w.summary,
          url: w.url ?? "",
          status: w.status === "published" ? "published" : "draft",
          htmlName: w.originalName,
          htmlSize: w.htmlSize,
          coverUrl: w.coverPath ? `/uploads/${w.coverPath}` : null,
        }}
      />
      <section className="mt-12">
        <h2 className="mb-4 font-serif text-2xl tracking-tight">Pratinjau</h2>
        <HtmlStage src={htmlWorkSrc(w)} host={htmlWorkHost(w)} title={w.name} />
      </section>
    </div>
  );
}
