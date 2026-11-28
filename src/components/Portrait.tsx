/**
 * Çizim karakter portresi (SVG, özgün düz stil). Görünüm vakadaki `look` alanından gelir;
 * yoksa karakter kimliğinden deterministik olarak üretilir. Duygu kaş ve ağızla verilir.
 */
import type { Emotion } from "@/lib/trial/phases";
import type { Look } from "@/lib/cases/schema";

const SKIN = ["#f6d7bd", "#eac09b", "#d6a07a", "#b27852", "#7f5539"];
const HAIR_COLOR = { siyah: "#2a2320", kahve: "#5a3a26", kumral: "#9a6b3f", sari: "#d8b25c", kir: "#b9b6b0", kizil: "#9c4a2a" } as const;
const OUTFIT = {
  cubbe: { body: "#1d1f2b", detail: "#7a1f2b" },
  cubbe_avukat: { body: "#1d1f2b", detail: "#2f5a46" },
  gomlek: { body: "#e9e4d8", detail: "#9aa3b5" },
  ceket: { body: "#3b4a63", detail: "#e9e4d8" },
  kazak: { body: "#7a5c3e", detail: "#5d4530" },
  sweat: { body: "#4f6d7a", detail: "#3c5560" },
  onluk: { body: "#f4f2ec", detail: "#7fa7c4" },
} as const;

export type Outfit = keyof typeof OUTFIT;

function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return h >>> 0;
}

/** look yoksa kimlikten tutarlı bir görünüm üret (saç stili nötr). */
export function defaultLook(id: string): Look {
  const h = hash(id);
  const colors = ["siyah", "kahve", "kumral", "siyah", "kahve"] as const;
  return {
    skin: h % SKIN.length,
    hair: (["kisa", "dalgali", "kisa", "orta"] as const)[(h >> 3) % 4],
    hairColor: colors[(h >> 6) % colors.length],
    age: "orta",
    glasses: (h >> 9) % 5 === 0,
    outfit: (["gomlek", "kazak", "sweat", "ceket"] as const)[(h >> 11) % 4],
  };
}

function Hair({ style, color, back }: { style: Look["hair"]; color: string; back?: boolean }) {
  if (back) {
    // Başın arkasında kalan uzun saç
    if (style === "uzun") return <path d="M26 44 Q24 78 34 86 L66 86 Q76 78 74 44 Z" fill={color} />;
    if (style === "topuz") return <circle cx="50" cy="20" r="9" fill={color} />;
    return null;
  }
  switch (style) {
    case "kel":
      return <path d="M30 40 Q30 34 34 32 M70 40 Q70 34 66 32" stroke={color} strokeWidth="4" fill="none" strokeLinecap="round" />;
    case "kisa":
      return <path d="M29 42 Q28 22 50 21 Q72 22 71 42 Q66 31 50 30 Q36 30 29 42 Z" fill={color} />;
    case "orta":
      return <path d="M28 48 Q25 20 50 20 Q75 20 72 48 L69 40 Q64 29 50 29 Q36 29 31 40 Z" fill={color} />;
    case "dalgali":
      return (
        <path
          d="M28 46 Q24 30 34 24 Q40 17 50 20 Q60 16 67 23 Q77 29 72 46 Q70 36 64 33 Q58 36 52 31 Q46 36 40 32 Q33 35 28 46 Z"
          fill={color}
        />
      );
    case "uzun":
    case "topuz":
      return <path d="M28 50 Q25 20 50 20 Q75 20 72 50 Q70 34 58 30 Q48 34 36 31 Q30 36 28 50 Z" fill={color} />;
  }
}

function Face({ emotion }: { emotion?: Emotion }) {
  const ink = "#2b2522";
  const brows: Record<Emotion, string> = {
    sakin: "M38 44 Q42 42 46 44 M54 44 Q58 42 62 44",
    sinirli: "M37 42 L46 46 M63 42 L54 46",
    saskin: "M37 40 Q42 36 46 40 M54 40 Q58 36 63 40",
    gergin: "M37 43 L46 43 M54 41 Q58 39 63 43",
    uzgun: "M37 45 L46 42 M63 45 L54 42",
  };
  const mouths: Record<Emotion, React.ReactNode> = {
    sakin: <path d="M43 62 Q50 67 57 62" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />,
    sinirli: <path d="M43 65 Q50 61 57 65" stroke={ink} strokeWidth="2.2" fill="none" strokeLinecap="round" />,
    saskin: <ellipse cx="50" cy="64" rx="3.5" ry="4.5" fill={ink} />,
    gergin: <path d="M42 63 L45 62 L48 64 L51 62 L54 64 L57 62" stroke={ink} strokeWidth="1.8" fill="none" strokeLinejoin="round" />,
    uzgun: <path d="M43 66 Q50 61 57 66" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />,
  };
  const e = emotion ?? "sakin";
  return (
    <g>
      <path d={brows[e]} stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {e === "saskin" ? (
        <>
          <circle cx="42" cy="50" r="2.6" fill={ink} />
          <circle cx="58" cy="50" r="2.6" fill={ink} />
        </>
      ) : (
        <>
          <ellipse cx="42" cy="50.5" rx="2.1" ry={e === "sinirli" ? 1.6 : 2.3} fill={ink} />
          <ellipse cx="58" cy="50.5" rx="2.1" ry={e === "sinirli" ? 1.6 : 2.3} fill={ink} />
        </>
      )}
      <path d="M50 52 Q48 57 51 58" stroke="#00000033" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      {mouths[e]}
      {e === "gergin" && <path d="M68 38 Q71 43 68 45 Q65 43 68 38 Z" fill="#8ec5e6" />}
      {e === "uzgun" && <path d="M38 55 Q40 54 41 56" stroke="#00000022" strokeWidth="1.2" fill="none" />}
    </g>
  );
}

export function PortraitSvg({
  look,
  emotion,
  title,
  className = "",
}: {
  look: Look;
  emotion?: Emotion;
  title: string;
  className?: string;
}) {
  const skin = SKIN[look.skin] ?? SKIN[1];
  const hair = HAIR_COLOR[look.age === "yasli" ? "kir" : look.hairColor];
  const outfit = OUTFIT[look.outfit];
  const robe = look.outfit === "cubbe" || look.outfit === "cubbe_avukat";
  const uid = `p${hash(title + look.outfit + look.skin)}`;
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={title} className={className}>
      <defs>
        <clipPath id={uid}>
          <circle cx="50" cy="50" r="50" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${uid})`}>
        <rect width="100" height="100" fill="#e8e2d3" />
        <circle cx="50" cy="38" r="40" fill="#f3efe5" />
        <Hair style={look.hair} color={hair} back />
        {/* Gövde */}
        <path d="M14 104 Q16 78 50 74 Q84 78 86 104 Z" fill={outfit.body} />
        {robe ? (
          <>
            <path d="M38 76 L50 92 L62 76 Q56 74 50 74 Q44 74 38 76 Z" fill="#f4f1ea" />
            <path d="M33 78 L44 104 M67 78 L56 104" stroke={outfit.detail} strokeWidth="7" />
          </>
        ) : look.outfit === "ceket" ? (
          <>
            <path d="M41 76 L50 90 L59 76 Z" fill={outfit.detail} />
            <path d="M41 76 L47 100 M59 76 L53 100" stroke="#2c374b" strokeWidth="2" />
          </>
        ) : look.outfit === "onluk" ? (
          <path d="M42 76 L50 86 L58 76" stroke={outfit.detail} strokeWidth="3" fill="none" />
        ) : (
          <path d="M42 76 Q50 84 58 76" stroke={outfit.detail} strokeWidth="3" fill="none" />
        )}
        {/* Boyun ve baş */}
        <rect x="44" y="62" width="12" height="14" rx="5" fill={skin} />
        <ellipse cx="50" cy="48" rx="21" ry="24" fill={skin} />
        <ellipse cx="29.5" cy="50" rx="3" ry="5" fill={skin} />
        <ellipse cx="70.5" cy="50" rx="3" ry="5" fill={skin} />
        {look.age === "yasli" && (
          <path d="M37 57 Q40 59 42 57 M58 57 Q60 59 63 57" stroke="#00000026" strokeWidth="1.2" fill="none" />
        )}
        <Hair style={look.hair} color={hair} />
        <Face emotion={emotion} />
        {look.glasses && (
          <g stroke="#2b2522" strokeWidth="1.6" fill="none">
            <circle cx="42" cy="50.5" r="5.5" />
            <circle cx="58" cy="50.5" r="5.5" />
            <path d="M47.5 50 L52.5 50" />
          </g>
        )}
      </g>
    </svg>
  );
}

/** Mahkeme rolleri için sabit görünümler. */
export const ROLE_LOOKS = {
  hakim: { skin: 1, hair: "kisa", hairColor: "kir", age: "yasli", glasses: true, outfit: "cubbe" },
  savci: { skin: 2, hair: "orta", hairColor: "siyah", age: "orta", glasses: false, outfit: "cubbe" },
  mudafi: { skin: 0, hair: "dalgali", hairColor: "kahve", age: "orta", glasses: false, outfit: "cubbe_avukat" },
} satisfies Record<string, Look>;
