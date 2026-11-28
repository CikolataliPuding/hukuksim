import type { EvidenceTag } from "@/lib/progress-client";

/**
 * Delil etiket rozetleri — soruşturma masası ve duruşma salonu aynı görünümü kullanır.
 * Renk tek başına anlam taşımasın diye her rozette simge + metin var.
 */
export const TAG_STYLE = {
  onemli: { icon: "★", label: "Önemli", cls: "border-accent bg-accent text-on-accent" },
  lehe: { icon: "▲", label: "Sanık lehine", cls: "border-success/50 bg-success-bg text-success" },
  aleyhe: { icon: "▼", label: "Sanık aleyhine", cls: "border-danger/50 bg-danger-bg text-danger" },
} as const;

/** Etiketli kartın kenar rengi: yön varsa yeşil/kırmızı, yalnızca önemliyse lacivert (kırmızıyla karışmasın). */
export function tagBorder(t: EvidenceTag | undefined): string {
  if (t?.yon === "lehe") return "border-l-4 border-l-success";
  if (t?.yon === "aleyhe") return "border-l-4 border-l-danger";
  if (t?.onemli) return "border-l-4 border-l-primary";
  return "";
}

export default function EvidenceTagBadges({
  tag,
  size = "md",
}: {
  tag: EvidenceTag | undefined;
  size?: "sm" | "md";
}) {
  if (!tag?.onemli && !tag?.yon) return null;
  const pad = size === "sm" ? "px-1.5 py-0 text-[10px]" : "px-2 py-0.5 text-xs";
  const items = [
    ...(tag.onemli ? [TAG_STYLE.onemli] : []),
    ...(tag.yon ? [TAG_STYLE[tag.yon]] : []),
  ];
  return (
    <span className="inline-flex flex-wrap gap-1">
      {items.map((s) => (
        <span
          key={s.label}
          className={`inline-flex items-center gap-1 rounded-full border font-semibold uppercase tracking-wide ${pad} ${s.cls}`}
        >
          <span aria-hidden>{s.icon}</span>
          {s.label}
        </span>
      ))}
    </span>
  );
}
