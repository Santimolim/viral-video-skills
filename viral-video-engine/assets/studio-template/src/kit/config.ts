// Central configuration. Every default lives here; a video overrides it in storyboard.json "meta".
export const DESIGN = { w: 1080, h: 1920 }; // all kit coordinates are in this design space (9:16)

export const VIDEO_DEFAULTS = { width: 1080, height: 1920, fps: 30, lang: "es" };

// Caption system (REFERENCE_STYLE_BIBLE §5). Sizes in design px.
export const CAPTION = {
  fontFamily: "Figtree, 'Segoe UI', Arial, sans-serif",
  fontSize: 66,
  fontWeight: 600,
  lineHeight: 1.2,
  maxWidth: 640,
  top: 0.168,            // block top as fraction of height
  maxWordsPerChunk: 7,
  maxCharsPerChunk: 32,
  pauseBreak: 0.34,      // s of silence that forces a new chunk
  revealFrames: 3,
  exitFrames: 3,
  boxDelay: 0.1,         // keyword box lag after the word (s)
  wordLead: 0.03,        // word shows this many s before its onset
};

export type CaptionTheme = { active: string; past: string; box: string; boxFill: string; handle: string; shadow: string };
export const CAPTION_THEMES: Record<string, CaptionTheme> = {
  dark: { active: "#FFFFFF", past: "#7D8291", box: "#2E77EB", boxFill: "rgba(18,40,92,0.45)", handle: "#3B82F6", shadow: "0 2px 14px rgba(0,0,0,0.45)" },
  light: { active: "#16181D", past: "#8E949C", box: "#2E77EB", boxFill: "rgba(46,119,235,0.12)", handle: "#3B82F6", shadow: "0 1px 8px rgba(255,255,255,0.6)" },
};

export type StylePalette = {
  id: string; caption: keyof typeof CAPTION_THEMES;
  bgTop: string; bgMid: string; bgBottom: string;
  accent: string; accent2: string; concept: string; ink: string; glow: string;
};
// Family palettes (references/styles/*.md). Values measured from the references.
export const STYLES: Record<string, StylePalette> = {
  nocturne: { id: "nocturne", caption: "dark", bgTop: "#0E1230", bgMid: "#172753", bgBottom: "#0A1530", accent: "#EFD28C", accent2: "#5EC8FF", concept: "#5EC8FF", ink: "#05070F", glow: "#FFD27A" },
  golden:   { id: "golden",   caption: "dark", bgTop: "#4A1C2E", bgMid: "#8A3A2E", bgBottom: "#120507", accent: "#EFD28C", accent2: "#FF9F43", concept: "#B26BFF", ink: "#0B0306", glow: "#FFC56B" },
  stage:    { id: "stage",    caption: "dark", bgTop: "#050C1C", bgMid: "#2A2A4B", bgBottom: "#17284C", accent: "#EFD28C", accent2: "#F26B3A", concept: "#2DD4BF", ink: "#03060E", glow: "#9FB8FF" },
  studio:   { id: "studio",   caption: "light", bgTop: "#E8EAEC", bgMid: "#D9DCDF", bgBottom: "#90969A", accent: "#D8262E", accent2: "#2E77EB", concept: "#D8262E", ink: "#1A1A1A", glow: "#FFF4D6" },
};

export const GOLD = { top: "#F8D898", bottom: "#E2BC66", flat: "#EFD28C" };
export const CHIP = { bg: "rgba(17,23,37,0.86)", border: "rgba(255,255,255,0.14)", radius: 22 };
export const FONTS = { sans: CAPTION.fontFamily, serif: "'Cormorant Garamond', Georgia, serif" };
