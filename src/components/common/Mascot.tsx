import { cn } from "@/lib/utils";

export type MascotMood = "happy" | "worried" | "sleepy" | "celebrate";

interface MascotProps {
  size?: number;
  mood?: MascotMood;
  /**
   * none: diam (default). blink: hanya berkedip & cincin berputar — aman untuk logo kecil.
   * full: berkedip + gerak sesuai mood (melayang, gemetar, napas tidur, loncat) + keringat/zzz.
   * Semua gerak mati otomatis kalau "kurangi gerakan" aktif di perangkat.
   */
  motion?: "none" | "blink" | "full";
  className?: string;
}

const MOUTH: Record<MascotMood, string> = {
  happy: "M34 53 Q42 61 50 53",
  worried: "M36 56 Q42 51 48 56",
  sleepy: "M38 55 h8",
  celebrate: "M33 51 Q42 66 51 51 Z",
};

const MOOD_MOTION: Record<MascotMood, string> = {
  happy: "motion-safe:animate-koin-bob",
  worried: "motion-safe:animate-koin-shake",
  sleepy: "motion-safe:animate-koin-breathe",
  celebrate: "motion-safe:animate-koin-hop",
};

/** Koin, the app's coin mascot. Decorative only. */
export function Mascot({ size = 84, mood = "happy", motion = "none", className }: MascotProps) {
  const moving = motion !== "none";
  const sleeping = mood === "sleepy";
  // Kedip & putar harus berpusat di elemen SVG-nya sendiri, bukan di pojok kanvas
  const selfCenter = "[transform-box:fill-box] [transform-origin:center]";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 84 84"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0 overflow-visible", motion === "full" && ["origin-bottom", MOOD_MOTION[mood]], className)}
    >
      <circle cx="42" cy="44" r="32" fill="#ffd447" stroke="#1e1b18" strokeWidth="3.5" />
      <circle
        cx="42"
        cy="44"
        r="24"
        fill="none"
        stroke="#e8a900"
        strokeWidth="3"
        strokeDasharray="4 5"
        className={cn(moving && selfCenter, moving && "motion-safe:animate-koin-spin")}
      />
      {sleeping ? (
        <g stroke="#1e1b18" strokeWidth="3" strokeLinecap="round">
          <path d="M28 39 q4 3 8 0" />
          <path d="M48 39 q4 3 8 0" />
        </g>
      ) : (
        <>
          <ellipse cx="32" cy="38" rx="4.5" ry="4.5" fill="#1e1b18" className={cn(moving && selfCenter, moving && "motion-safe:animate-koin-blink")} />
          <ellipse cx="52" cy="38" rx="4.5" ry="4.5" fill="#1e1b18" className={cn(moving && selfCenter, moving && "motion-safe:animate-koin-blink")} />
          <circle cx="33.5" cy="36.5" r="1.4" fill="#ffffff" />
          <circle cx="53.5" cy="36.5" r="1.4" fill="#ffffff" />
        </>
      )}
      <ellipse cx="25" cy="48" rx="4.5" ry="3" fill="#ff9ebb" />
      <ellipse cx="59" cy="48" rx="4.5" ry="3" fill="#ff9ebb" />
      <path
        d={MOUTH[mood]}
        stroke="#1e1b18"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={mood === "celebrate" ? "#ff5c7a" : "none"}
      />
      {motion === "full" && mood === "worried" && (
        <path
          d="M71 16 q4 7 0 10 q-4 -3 0 -10z"
          fill="#8fd3ff"
          stroke="#1e1b18"
          strokeWidth="2"
          className="motion-safe:animate-koin-drip"
        />
      )}
      {motion === "full" && sleeping && (
        <g fill="#1e1b18" fontWeight="700" fontFamily="var(--font-fredoka), sans-serif">
          <text x="62" y="18" fontSize="10" className="motion-safe:animate-koin-zzz">
            z
          </text>
          <text x="68" y="10" fontSize="8" className="motion-safe:animate-koin-zzz [animation-delay:0.8s]">
            z
          </text>
        </g>
      )}
    </svg>
  );
}
