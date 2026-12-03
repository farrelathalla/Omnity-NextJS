"use client";

import { useId, useRef, useState } from "react";
import { saveHtmlWork, type SaveHtmlWorkState } from "@/app/(admin)/admin/karya/actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { useFormAction } from "@/components/forms/use-form-action";
import { workTypes } from "@/content/works";
import { slugify } from "@/lib/slug";
import { cn } from "@/lib/utils";

export type HtmlWorkFormInitial = {
  id?: string;
  name: string;
  slug: string;
  category: string;
  type: string;
  year: string;
  summary: string;
  url: string;
  status: "draft" | "published";
  /** current file, when editing */
  htmlName?: string | null;
  htmlSize?: number;
  coverUrl?: string | null;
};

const MAX_HTML = 10 * 1024 * 1024;
const MAX_COVER = 8 * 1024 * 1024;
const kb = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export function HtmlWorkForm({ initial }: { initial: HtmlWorkFormInitial }) {
  const uid = useId();
  const id = (n: string) => `${uid}-${n}`;
  const { state, pending, onSubmit } = useFormAction<SaveHtmlWorkState>(saveHtmlWork, {});
  const errors = state.errors ?? {};

  const [name, setName] = useState(initial.name);
  const [slug, setSlug] = useState(initial.slug);
  const slugTouched = useRef(!!initial.slug);
  const [summary, setSummary] = useState(initial.summary);
  const [htmlInfo, setHtmlInfo] = useState("");
  const [clientError, setClientError] = useState<{ html?: string; cover?: string }>({});
  const [removeCover, setRemoveCover] = useState(false);

  const isNew = !initial.id;

  return (
    <form
      onSubmit={(e) => {
        const fd = new FormData(e.currentTarget);
        const html = fd.get("html");
        const cover = fd.get("cover");
        const errs: typeof clientError = {};
        if (isNew && !(html instanceof File && html.size > 0)) errs.html = "File HTML wajib diisi.";
        if (html instanceof File && html.size > MAX_HTML) errs.html = "Ukuran file HTML maksimal 10 MB.";
        if (cover instanceof File && cover.size > MAX_COVER) errs.cover = "Ukuran gambar maksimal 8 MB.";
        setClientError(errs);
        if (errs.html || errs.cover) {
          e.preventDefault();
          return;
        }
        onSubmit(e);
      }}
      className="grid gap-8 lg:grid-cols-[1fr_20rem]"
      noValidate
    >
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}

      <div className="space-y-6">
        {state.message ? (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {state.message}
          </p>
        ) : null}

        <Field
          label="File HTML"
          htmlFor={id("html")}
          error={clientError.html ?? errors.html}
          hint={
            initial.htmlName
              ? `Sekarang: ${initial.htmlName} (${kb(initial.htmlSize ?? 0)}). Pilih file baru hanya bila ingin menggantinya.`
              : "Satu file .html, maksimal 10 MB. CSS, JavaScript, dan gambar harus ada di dalam file atau dari link https (CDN), karena file lain di folder tidak ikut terunggah."
          }
        >
          <input
            id={id("html")}
            name="html"
            type="file"
            accept=".html,.htm,text/html"
            onChange={(e) => {
              const f = e.currentTarget.files?.[0];
              setHtmlInfo(f ? `${f.name} · ${kb(f.size)}` : "");
              if (f && !name) {
                const base = f.name.replace(/\.(html?|HTML?)$/, "").replace(/[-_]+/g, " ").trim();
                if (base && base.toLowerCase() !== "index") setName(base.charAt(0).toUpperCase() + base.slice(1));
              }
            }}
            className="block w-full rounded-[11px] border border-dashed border-line bg-surface px-3.5 py-6 text-sm file:mr-4 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:border-ink/30"
          />
          {htmlInfo ? <p className="text-sm text-ink">Dipilih: {htmlInfo}</p> : null}
        </Field>

        <Field label="Nama karya" htmlFor={id("name")} error={errors.name}>
          <Input
            id={id("name")}
            name="name"
            required
            maxLength={160}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugTouched.current) setSlug(slugify(e.target.value));
            }}
            aria-invalid={!!errors.name}
          />
        </Field>

        <Field
          label="Alamat halaman"
          htmlFor={id("slug")}
          error={errors.slug}
          hint={`omnity.co.id/karya/${slug || slugify(name) || "..."}`}
        >
          <Input
            id={id("slug")}
            name="slug"
            maxLength={120}
            value={slug}
            onChange={(e) => {
              slugTouched.current = true;
              setSlug(e.target.value);
            }}
            placeholder="otomatis dari nama"
          />
        </Field>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Kategori / industri" htmlFor={id("category")} error={errors.category} hint="Mis. Pendidikan, Hospitality, Fintech">
            <Input id={id("category")} name="category" required maxLength={80} defaultValue={initial.category} aria-invalid={!!errors.category} />
          </Field>
          <Field label="Jenis karya" htmlFor={id("type")} error={errors.type}>
            <Select id={id("type")} name="type" defaultValue={initial.type || workTypes[0]}>
              {workTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Tahun (opsional)" htmlFor={id("year")} error={errors.year}>
            <Input id={id("year")} name="year" inputMode="numeric" maxLength={4} defaultValue={initial.year} placeholder="2026" aria-invalid={!!errors.year} />
          </Field>
          <Field label="Link situs live (opsional)" htmlFor={id("url")} error={errors.url}>
            <Input id={id("url")} name="url" type="url" maxLength={400} defaultValue={initial.url} placeholder="https://..." aria-invalid={!!errors.url} />
          </Field>
        </div>

        <Field
          label="Ringkasan"
          htmlFor={id("summary")}
          error={errors.summary}
          hint={`${summary.length}/600. Tampil di kartu portfolio dan di bagian atas halaman karya.`}
        >
          <Textarea
            id={id("summary")}
            name="summary"
            required
            maxLength={600}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            aria-invalid={!!errors.summary}
          />
        </Field>
      </div>

      <aside className="space-y-6">
        <div className="rounded-card border border-line bg-surface p-5">
          <p className="text-sm font-medium">Status</p>
          <div className="mt-3 space-y-2">
            {(
              [
                ["published", "Terbit", "Langsung tampil di halaman Karya."],
                ["draft", "Draf", "Hanya terlihat di admin."],
              ] as const
            ).map(([value, label, hint]) => (
              <label key={value} className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3 has-[:checked]:border-ink has-[:checked]:bg-sand/60">
                <input type="radio" name="status" value={value} defaultChecked={initial.status === value} className="mt-1 accent-[var(--color-ink)]" />
                <span>
                  <span className="block text-sm font-medium">{label}</span>
                  <span className="block text-xs text-muted">{hint}</span>
                </span>
              </label>
            ))}
          </div>
          <Button type="submit" className="mt-5 w-full" disabled={pending}>
            {pending ? "Menyimpan..." : isNew ? "Unggah & simpan" : "Simpan perubahan"}
          </Button>
        </div>

        <div className="rounded-card border border-line bg-surface p-5">
          <Field
            label="Gambar sampul (opsional)"
            htmlFor={id("cover")}
            error={clientError.cover ?? errors.cover}
            hint="JPG/PNG/WebP, maks 8 MB, idealnya 16:10. Tanpa gambar, kartu menampilkan pratinjau langsung halaman HTML-nya."
          >
            {initial.coverUrl && !removeCover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={initial.coverUrl} alt="" className="aspect-[16/10] w-full rounded-lg border border-line object-cover object-top" />
            ) : null}
            <input
              id={id("cover")}
              name="cover"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
              className={cn(
                "block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-ink/5 file:px-3 file:py-1.5 file:text-sm file:font-medium",
              )}
            />
            {initial.coverUrl ? (
              <label className="flex items-center gap-2 text-sm text-muted">
                <input type="checkbox" name="removeCover" value="1" checked={removeCover} onChange={(e) => setRemoveCover(e.target.checked)} />
                Hapus gambar sampul
              </label>
            ) : null}
          </Field>
        </div>
      </aside>
    </form>
  );
}
