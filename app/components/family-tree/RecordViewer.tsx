import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "./icons";
import type { RecordImage } from "./types";

function Highlight({ box }: { box: [number, number, number, number] }) {
  const [x, y, w, h] = box;
  return (
    <div
      className="pointer-events-none absolute rounded-[3px] border-2 border-[#E0A526] bg-[#F5C542]/20 shadow-[0_0_0_9999px_rgba(20,18,15,0.28)]"
      style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` }}
    />
  );
}

export function RecordThumb({ image, title, onOpen }: { image: RecordImage; title: string; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative mt-2.5 block w-full overflow-hidden rounded-xl border border-black/[0.08] bg-[#EFEBE3]"
      title="View the record"
    >
      <div className="relative mx-auto w-fit">
        <img src={image.file} alt={title} loading="lazy" className="block max-h-44 w-auto max-w-full" />
        {image.box && <Highlight box={image.box} />}
      </div>
    </button>
  );
}

export function RecordViewer({
  image,
  title,
  onClose,
}: {
  image: RecordImage;
  title: string;
  onClose: () => void;
}) {
  const [zoomed, setZoomed] = useState(Boolean(image.box));
  const hlRef = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (loaded && hlRef.current) hlRef.current.scrollIntoView({ block: "center", inline: "center" });
  }, [loaded, zoomed]);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex flex-col bg-[#14120F]/90" onClick={onClose}>
      <div className="flex items-start justify-between gap-4 px-5 py-3 text-[#F4F1EA]" onClick={(e) => e.stopPropagation()}>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{title}</div>
          {image.note && <div className="mt-0.5 text-xs text-[#C9C3B6]">Highlighted: {image.note}</div>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            className="rounded-full border border-white/20 px-3 py-1 text-xs hover:bg-white/10"
          >
            {zoomed ? "Fit to screen" : "Actual size"}
          </button>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 hover:bg-white/10" title="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-auto" onClick={(e) => e.stopPropagation()}>
        <div className={zoomed ? "relative mx-auto w-max" : "flex h-full items-center justify-center p-4"}>
          <div className="relative">
            <img
              src={image.file}
              alt={title}
              onLoad={() => setLoaded(true)}
              className={zoomed ? "block max-w-none" : "block max-h-[calc(100vh-7rem)] max-w-full"}
            />
            {image.box && (
              <>
                <Highlight box={image.box} />
                <div
                  ref={hlRef}
                  className="absolute"
                  style={{
                    left: `${image.box[0] * 100}%`,
                    top: `${image.box[1] * 100}%`,
                    width: `${image.box[2] * 100}%`,
                    height: `${image.box[3] * 100}%`,
                  }}
                />
              </>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
