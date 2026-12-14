// Storyboard schema (storyboard/storyboard-engine.md documents every field).
export type Anchor = number | string; // seconds, "w12", "w12e", "@word", "@word#2", "@word+0.2", "end", "s3" (scene start)
export type Word = { w: string; s: number; e: number };

export type CameraKey = { t: number; s?: number; x?: number; y?: number; r?: number }; // t: 0..1 of scene
export type CameraSpec = {
  preset?: "push" | "pull" | "driftL" | "driftR" | "tiltUp" | "tiltDown" | "none";
  amount?: number;              // preset strength (default 0.05 = 5 %)
  keys?: CameraKey[];           // overrides preset
  origin?: [number, number];    // transform origin as fractions
  settle?: boolean;             // start 118 % and ease to 100 % (cut + settle)
  free?: boolean;               // disable the edge-coverage clamp (only if the scene paints overscan itself)
};

export type ElementSpec = {
  type: string;                 // kit element name (see kit/registry.tsx)
  in?: Anchor; out?: Anchor;    // default: scene start / scene end
  layer?: "world" | "screen";   // world = moves with camera (default screen)
  props?: Record<string, unknown>;
};

export type SceneSpec = {
  id: string;
  from: Anchor; to?: Anchor;
  component: string;            // scene component in the video's scenes.tsx
  props?: Record<string, unknown>;
  camera?: CameraSpec;
  transition?: "cut" | "flash" | "fade";
  elements?: ElementSpec[];
  note?: string;                // narration / intent (ignored by renderer)
};

export type Storyboard = {
  meta: { slug: string; title: string; style: string; lang?: string; fps?: number; width?: number; height?: number;
          duration?: number; audio?: string; tail?: number };
  captions?: { breaks?: Anchor[]; highlights?: Anchor[]; icons?: Record<string, string>; theme?: string; hide?: boolean; mode?: "box" | "color"; accent?: string };
  scenes: SceneSpec[];
};
