"use client";

import { useEffect, useRef, useState } from "react";

const VIEW_W = 1280;
const VIEW_H = 800;

/**
 * Live, scaled-down view of an uploaded page for cards without a cover image:
 * the page is laid out at 1280x800 and shrunk to the card. Not interactive.
 */
export function HtmlThumb({ src, title }: { src: string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / VIEW_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={box} className="pointer-events-none absolute inset-0 overflow-hidden bg-white" aria-hidden="true">
      {scale > 0 ? (
        <iframe
          src={src}
          title={title}
          tabIndex={-1}
          loading="lazy"
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
          className="origin-top-left border-0"
          style={{ width: VIEW_W, height: VIEW_H, transform: `scale(${scale})` }}
        />
      ) : null}
    </div>
  );
}
