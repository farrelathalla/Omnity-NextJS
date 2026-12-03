import type { Metadata } from "next";
import { CtaBand } from "@/components/home/cta-band";
import { PageHero } from "@/components/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Container, Em } from "@/components/ui/section";
import { WorkGrid } from "@/components/work-grid";
import { workCard, works, workTypes } from "@/content/works";
import { getPublishedHtmlWorks, htmlWorkCard } from "@/lib/html-works";

export const metadata: Metadata = {
  title: "Karya",
  description:
    "Website, platform, dan aplikasi yang pernah kami bangun: OmniPay, C-Access, SB Hospitality, Saiga Conservation Alliance, dan lainnya. Sebagian bisa langsung dicoba.",
  alternates: { canonical: "/karya" },
};

// Rendered on demand and cached for a minute; Admin > Karya revalidates it on every change.
export const revalidate = 60;

export default async function WorksPage() {
  // Uploaded works (newest first) above the hand-made ones.
  const uploaded = (await getPublishedHtmlWorks()).map(htmlWorkCard);
  const cards = [...uploaded, ...works.map(workCard)];
  return (
    <>
      <PageHero
        kicker="Karya"
        crumbs={[{ label: "Karya", href: "/karya" }]}
        title={
          <>
            Karya yang <Em tone="ink">pernah kami buat.</Em>
          </>
        }
        lead="Website, platform pembayaran, dan aplikasi mobile, dari organisasi konservasi internasional sampai industri manufaktur dan hospitality. Proyek bertanda Bisa dicoba punya pratinjau interaktif."
        actions={
          <ButtonLink href="/mulai" shape="pill">
            Mulai Proyek
          </ButtonLink>
        }
      />
      <section className="pb-24">
        <Container>
          <WorkGrid works={cards} types={workTypes} />
        </Container>
      </section>
      <CtaBand />
    </>
  );
}
