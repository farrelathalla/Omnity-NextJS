import type { Metadata } from "next";
import Link from "next/link";
import { DeleteHtmlWorkButton } from "@/components/admin/delete-html-work-button";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { listAdminHtmlWorks } from "@/lib/html-works";
import { formatDateId } from "@/lib/utils";

export const metadata: Metadata = { title: "Karya" };
export const dynamic = "force-dynamic";

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function AdminWorksPage({ searchParams }: PageProps<"/admin/karya">) {
  await requireAdmin("/admin/karya");
  const sp = await searchParams;
  const rows = await listAdminHtmlWorks();

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl tracking-tight">Karya</h1>
          <p className="mt-1 max-w-xl text-muted">
            Unggah halaman portfolio sebagai file .html. Karya berstatus Terbit langsung tampil di{" "}
            <Link href="/karya" target="_blank" className="text-accent hover:underline">
              halaman Karya
            </Link>
            .
          </p>
        </div>
        <ButtonLink href="/admin/karya/baru">Unggah karya</ButtonLink>
      </div>

      {first(sp.dihapus) ? (
        <p role="status" className="mt-6 rounded-xl bg-leaf-50 px-4 py-3 text-sm text-leaf">
          Karya dihapus.
        </p>
      ) : null}

      <div className="mt-6 overflow-x-auto rounded-card border border-line bg-surface">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="border-b border-line bg-sand/60 text-xs uppercase tracking-wider text-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Karya</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Diubah</th>
              <th className="px-4 py-3 text-right font-semibold">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-muted">
                  Belum ada karya yang diunggah. Klik Unggah karya untuk menambahkan yang pertama.
                </td>
              </tr>
            ) : (
              rows.map((w) => (
                <tr key={w.id} className="hover:bg-sand/40">
                  <td className="max-w-md px-4 py-3">
                    <Link href={`/admin/karya/${w.id}`} className="font-medium text-ink hover:underline">
                      {w.name}
                    </Link>
                    <p className="truncate text-xs text-muted">
                      /karya/{w.slug} · {w.category} · {w.type}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {w.status === "published" ? <Badge tone="leaf">Terbit</Badge> : <Badge>Draf</Badge>}
                  </td>
                  <td className="px-4 py-3 text-muted">{formatDateId(w.updatedAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-4">
                      <Link href={`/admin/karya/${w.id}`} className="font-medium text-accent hover:underline">
                        Edit
                      </Link>
                      {w.status === "published" ? (
                        <Link href={`/karya/${w.slug}`} target="_blank" className="text-muted hover:text-ink">
                          Lihat
                        </Link>
                      ) : null}
                      <DeleteHtmlWorkButton id={w.id} name={w.name} />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-sm text-muted">
        Karya bawaan (OmniPay, SB Hospitality, dan lainnya) tetap tampil; daftar ini hanya berisi karya yang
        diunggah lewat admin, dan tampil paling atas di halaman Karya.
      </p>
    </div>
  );
}
