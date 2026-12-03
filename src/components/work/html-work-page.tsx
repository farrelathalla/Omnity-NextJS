import { CtaBand } from "@/components/home/cta-band";
import { Icon } from "@/components/icon";
import { JsonLd } from "@/components/json-ld";
import { PageHero } from "@/components/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Container, Section } from "@/components/ui/section";
import { HtmlStage } from "@/components/work/html-stage";
import type { HtmlWork } from "@/db/schema";
import { htmlWorkHost, htmlWorkSrc } from "@/lib/html-works";
import { siteUrl } from "@/lib/site";

/** /karya/<slug> for a page uploaded through Admin > Karya. */
export function HtmlWorkPage({ work: w }: { work: HtmlWork }) {
  const host = htmlWorkHost(w);
  return (
    <>
      <PageHero
        kicker={w.category}
        crumbs={[
          { label: "Karya", href: "/karya" },
          { label: w.name, href: `/karya/${w.slug}` },
        ]}
        title={w.name}
        lead={w.summary}
        actions={
          <>
            {w.url ? (
              <ButtonLink href={w.url} target="_blank" rel="noopener noreferrer" size="lg" shape="pill">
                Kunjungi {host}
                <Icon name="arrow-up-right" className="size-4" />
              </ButtonLink>
            ) : null}
            <ButtonLink href="/mulai" variant={w.url ? "secondary" : "primary"} size="lg" shape="pill">
              Buat yang serupa
            </ButtonLink>
          </>
        }
      />
      <Section className="pb-14 pt-0 sm:pb-20 sm:pt-0">
        <Container>
          <div className="mx-auto max-w-[1100px]">
            <HtmlStage src={htmlWorkSrc(w)} host={host} title={w.name} />
            <p className="mt-4 text-sm text-muted">
              {w.type}
              {w.year ? ` · ${w.year}` : ""} · Halaman ini bisa digulir dan diklik langsung di dalam jendela.
            </p>
          </div>
        </Container>
      </Section>
      <CtaBand />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CreativeWork",
          name: w.name,
          description: w.summary,
          mainEntityOfPage: `${siteUrl}/karya/${w.slug}`,
          ...(w.coverPath ? { image: `${siteUrl}/uploads/${w.coverPath}` } : {}),
          ...(w.url ? { url: w.url } : {}),
          creator: { "@type": "Organization", name: "Omnity" },
          about: w.category,
        }}
      />
    </>
  );
}
