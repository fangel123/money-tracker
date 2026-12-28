import type { CostumeId } from "@/lib/costumes";
import { PX, pixelRects } from "@/components/common/pixel";

interface Sprite {
  /** Posisi pojok kiri atas di petak Koin 14×14; topi dan syal menjulur keluar petak. */
  x: number;
  y: number;
  rows: string[];
  palette: Record<string, string>;
}

const SPRITES: Record<Exclude<CostumeId, "plain">, Sprite> = {
  cap: {
    x: 1,
    y: -4,
    rows: [
      "...ooooooo....",
      "..oPPPPPPPo...",
      ".oPPPWWPPPPo..",
      ".oPPPWWPPPPo..",
      "oPPPPPPPPPPo..",
      "oDDDDDDDDDDDDo",
      "oooooooooooooo",
    ],
    palette: { o: PX.ink, P: PX.pink, D: "#c23e70", W: "#f2f0ff" },
  },
  // Digambar sebelum mata, jadi matanya tampak di dalam lensa
  glasses: {
    x: 1,
    y: 5,
    rows: ["...BB..BB...", "BBBWWBBWWBBB", "..BWWBBWWB..", "...BB..BB..."],
    palette: { B: "#2d6fd2", W: "#f2f0ff" },
  },
  scarf: {
    x: 0,
    y: 11,
    rows: [".oRRRRRRRRRRo.", ".oRDRRDRRDRRo.", "..oooooRRooo..", ".....oRRo.....", ".....oDDo.....", "......oo......"],
    palette: { o: PX.ink, R: "#ff5470", D: "#b52a45" },
  },
  caping: {
    x: -2,
    y: -4,
    rows: [
      "........oo........",
      ".......oTTo.......",
      ".....ooTTTToo.....",
      "...ooTTTSSTTTToo..",
      ".ooTTSTTTTTTSTTToo",
      "oTTSTTTTSSTTTTSTTo",
      "oooooooooooooooooo",
    ],
    palette: { o: PX.ink, T: "#e9bd74", S: "#b98742" },
  },
  crown: {
    x: 2,
    y: -4,
    rows: [".o..oo..o.", "oGooGGooGo", "oGGGGGGGGo", "oGPGCCGPGo", "oDDDDDDDDo", "oooooooooo"],
    palette: { o: PX.ink, G: "#ffae2b", P: PX.pink, C: PX.cyan, D: "#d47a12" },
  },
};

/** Kostum sebagai lapisan di dalam <svg> Koin. */
export function CostumeSprite({ id }: { id: CostumeId }) {
  if (id === "plain") return null;
  const { x, y, rows, palette } = SPRITES[id];
  return <g transform={`translate(${x} ${y})`}>{pixelRects(rows, palette, id)}</g>;
}
