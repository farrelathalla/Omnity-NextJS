"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";

const devices = [
  { id: "desktop", label: "Desktop", icon: "monitor", width: "100%" },
  { id: "mobile", label: "Ponsel", icon: "smartphone", width: "390px" },
] as const;

/**
 * An uploaded portfolio page (Admin > Karya) in a browser window. The iframe is
 * sandboxed without allow-same-origin (the route also sends a CSP sandbox), so the
 * page runs in an opaque origin and cannot touch the visitor's omnity.co.id session.
 */
export function HtmlStage({ src, host, title }: { src: string; host: string; title: string }) {
  const [device, setDevice] = useState<(typeof devices)[number]["id"]>("desktop");
  const current = devices.find((d) => d.id === device)!;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Ukuran layar" className="inline-flex rounded-full border border-line bg-surface p-1">
          {devices.map((d) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={device === d.id}
              onClick={() => setDevice(d.id)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors",
                device === d.id ? "bg-ink text-white" : "text-ink/70 hover:text-ink",
              )}
            >
              <Icon name={d.icon} className="size-4" />
              {d.label}
            </button>
          ))}
        </div>
        <a
          href={src}
          target="_blank"
          rel="noopener"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
        >
          Buka layar penuh
          <Icon name="arrow-up-right" className="size-4" />
        </a>
      </div>
      <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-pop">
        <div className="flex h-9 items-center gap-3 border-b border-line bg-sand px-3.5">
          <span aria-hidden="true" className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-ink/15" />
            <span className="size-2.5 rounded-full bg-ink/15" />
            <span className="size-2.5 rounded-full bg-ink/15" />
          </span>
          <span className="mx-auto flex max-w-[60%] items-center gap-1.5 truncate rounded-md bg-surface px-3 py-0.5 text-[0.7rem] text-muted">
            <Icon name="globe" className="size-3 shrink-0" />
            <span className="truncate">{host}</span>
          </span>
          <span className="w-10" aria-hidden="true" />
        </div>
        <div className="flex justify-center bg-sand/50">
          <iframe
            src={src}
            title={`${title}: pratinjau halaman`}
            sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads"
            referrerPolicy="no-referrer"
            className="block h-[78vh] min-h-[520px] border-0 bg-white transition-[width] duration-300"
            style={{ width: current.width, maxWidth: "100%" }}
          />
        </div>
      </div>
    </div>
  );
}
