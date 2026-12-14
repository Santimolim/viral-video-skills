import React, { useMemo } from "react";
import { geoContains, geoDistance, geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
// Natural Earth 110m land (public domain) packaged by world-atlas (ISC).
import landTopo from "world-atlas/land-110m.json";
// 50m land for zoomed-in maps (keeps islands such as the Balearics); chosen automatically when r > 900.
import land50Topo from "world-atlas/land-50m.json";
import { CHIP, FONTS } from "../config";
import { clamp, easeOut, prog, rng, springT } from "../ease";
import { useAnchor, useSceneTime } from "../time";
import type { Anchor } from "../types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const LAND = feature(landTopo as any, (landTopo as any).objects.land) as any;
const LAND50 = feature(land50Topo as any, (land50Topo as any).objects.land) as any;

// Major population centres (lon, lat) — used for brighter city-light clusters.
const CITIES: [number, number][] = [[-99.1, 19.4], [-74, 40.7], [-118.2, 34], [-87.6, 41.9], [-46.6, -23.5], [-58.4, -34.6], [-74.1, 4.7], [-77, -12], [-70.6, -33.4], [-43.2, -22.9], [-79.4, 43.7], [-123.1, 49.3], [-95.4, 29.8], [-80.2, 25.8], [-66.9, 10.5], [-84.1, 9.9], [-90.5, 14.6], [-75.6, 6.2], [-0.1, 51.5], [2.35, 48.85], [-3.7, 40.4], [13.4, 52.5], [12.5, 41.9], [37.6, 55.7], [28.9, 41], [31.2, 30], [3.4, 6.5], [36.8, -1.3], [28, -26.2], [18.4, -33.9], [55.3, 25.2], [51.4, 35.7], [72.8, 19], [77.2, 28.6], [88.4, 22.6], [90.4, 23.8], [100.5, 13.7], [106.8, -6.2], [103.8, 1.35], [121, 14.6], [114.2, 22.3], [121.5, 31.2], [116.4, 39.9], [126.9, 37.5], [139.7, 35.7], [135.5, 34.7], [151.2, -33.9], [144.9, -37.8], [174.8, -36.8], [-157.8, 21.3], [-117.2, 32.7], [-112, 33.4], [-104.9, 39.7], [-122.4, 37.8], [-71, 42.4], [-77, 38.9], [-100.3, 25.7], [-103.3, 20.7], [-98.2, 19], [-86.8, 21.2], [-115.5, 32.6], [-117, 32.5]];

function useLights(seed = 4) {
  return useMemo(() => {
    const r = rng(seed); const pts: { p: [number, number]; b: number }[] = [];
    for (let i = 0; i < 2600; i++) {
      const lon = r() * 360 - 180, lat = Math.asin(r() * 2 - 1) * 180 / Math.PI;
      if (lat < -56 || lat > 72) continue;
      if (geoContains(LAND, [lon, lat])) pts.push({ p: [lon, lat], b: 0.25 + r() * 0.45 });
    }
    CITIES.forEach(([lon, lat]) => { for (let k = 0; k < 9; k++) pts.push({ p: [lon + (r() - 0.5) * 2.4, lat + (r() - 0.5) * 1.8], b: 0.7 + r() * 0.3 }); });
    return pts;
  }, [seed]);
}

export type GlobePin = { lon: number; lat: number; label?: string; at?: Anchor; color?: string; beam?: number };
export type GlobeArc = { from: [number, number]; to: [number, number]; at?: Anchor; color?: string };

/**
 * Orthographic globe (pattern P1). mode "night": dark land + gold city lights + blue rim; "day": blue ocean, green land, clouds.
 * rotate = [lon, lat] centre (animate with rotateTo/spin). Pins drop on their anchor with beam + label.
 */
export const Globe: React.FC<{ x?: number; y?: number; r?: number; mode?: "night" | "day"; center?: [number, number]; centerTo?: [number, number];
  spin?: number; pins?: GlobePin[]; arcs?: GlobeArc[]; zoomFrom?: number }> =
  ({ x = 540, y = 1000, r = 420, mode = "night", center = [-90, 15], centerTo, spin = 0, pins = [], arcs = [], zoomFrom }) => {
  const { t, lt, d, start } = useSceneTime();
  const anchor = useAnchor();
  const lights = useLights();
  const pm = prog(lt, 0, Math.max(0.5, d), easeOut);
  const c: [number, number] = centerTo ? [center[0] + (centerTo[0] - center[0]) * pm, center[1] + (centerTo[1] - center[1]) * pm] : center;
  const rot: [number, number] = [-(c[0] + spin * lt), -c[1]];
  const R = r * (zoomFrom ? zoomFrom + (1 - zoomFrom) * prog(lt, 0, 0.6, easeOut) : 1);
  const proj = geoOrthographic().scale(R).translate([x, y]).rotate(rot).clipAngle(90);
  const path = geoPath(proj);
  const night = mode === "night";
  const vis = (p: [number, number]) => geoDistance(p, [-rot[0], -rot[1]]) < Math.PI / 2 - 0.05;
  return (
    <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={1} height={1}>
      <defs>
        <radialGradient id={`ocean-${mode}`} cx="40%" cy="35%"><stop offset="0%" stopColor={night ? "#14306E" : "#3C8AD8"} /><stop offset="100%" stopColor={night ? "#050B22" : "#123E86"} /></radialGradient>
        <radialGradient id="atmo"><stop offset="86%" stopColor="#3B82F6" stopOpacity="0" /><stop offset="93%" stopColor="#5EA8FF" stopOpacity="0.55" /><stop offset="100%" stopColor="#3B82F6" stopOpacity="0" /></radialGradient>
        <radialGradient id="shade" cx="35%" cy="30%"><stop offset="55%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.55" /></radialGradient>
      </defs>
      <circle cx={x} cy={y} r={R * 1.16} fill="url(#atmo)" />
      <circle cx={x} cy={y} r={R} fill={`url(#ocean-${mode})`} />
      <path d={path(geoGraticule10()) ?? ""} fill="none" stroke={night ? "#2A4A9A" : "#9CC8F0"} strokeOpacity={0.18} strokeWidth={1} />
      <path d={path(R > 900 ? LAND50 : LAND) ?? ""} fill={night ? "#16295C" : "#3E8E4F"} stroke={night ? "#3358A8" : "#2F6E3C"} strokeWidth={1.5} />
      {night ? <g style={{ filter: "drop-shadow(0 0 4px #FFC85A)" }}>
        {lights.map((L, i) => { if (!vis(L.p)) return null; const q = proj(L.p); if (!q) return null;
          return <circle key={i} cx={q[0]} cy={q[1]} r={1.4 + L.b * 1.8} fill="#FFD884" opacity={L.b * (0.8 + 0.2 * Math.sin(t * 2 + i))} />; })}
      </g> : <g opacity={0.75} style={{ filter: "blur(6px)" }}>
        {lights.filter((_, i) => i % 9 === 0).map((L, i) => { if (!vis(L.p)) return null; const q = proj([L.p[0] + 20, L.p[1] - 8]); if (!q) return null;
          return <ellipse key={i} cx={q[0]} cy={q[1]} rx={26} ry={12} fill="#fff" opacity={0.55} />; })}
      </g>}
      <circle cx={x} cy={y} r={R} fill="url(#shade)" />
      <circle cx={x} cy={y} r={R} fill="none" stroke="#6FB2FF" strokeWidth={4} strokeOpacity={0.55} style={{ filter: "blur(2px)" }} />
      {arcs.map((A, i) => {
        const s = A.at !== undefined ? anchor(A.at) : start; const p = prog(t, s, s + 0.8, easeOut);
        if (p <= 0) return null;
        const line = { type: "LineString", coordinates: [A.from, A.to] } as const;
        const dd = path(line as never) ?? "";
        return <path key={i} d={dd} fill="none" stroke={A.color ?? "#FFD27A"} strokeWidth={4} strokeDasharray="2000" strokeDashoffset={2000 * (1 - p)} style={{ filter: `drop-shadow(0 0 6px ${A.color ?? "#FFD27A"})` }} />;
      })}
      {pins.map((P, i) => {
        if (!vis([P.lon, P.lat])) return null; const q = proj([P.lon, P.lat]); if (!q) return null;
        const s = P.at !== undefined ? anchor(P.at) : start; const pop = springT(t - s, 220, 14); if (t < s) return null;
        const col = P.color ?? "#FFD27A"; const bh = (P.beam ?? 180) * prog(t, s + 0.05, s + 0.5, easeOut);
        const ring = ((t - s) % 1.6) / 1.6;
        return <g key={i}>
          <rect x={q[0] - 9} y={q[1] - bh} width={18} height={bh} fill={col} opacity={0.55} style={{ filter: "blur(5px)" }} />
          <rect x={q[0] - 3} y={q[1] - bh} width={6} height={bh} fill="#FFF7E0" opacity={0.8} />
          <circle cx={q[0]} cy={q[1]} r={40 * (0.3 + ring)} fill="none" stroke={col} strokeWidth={3} opacity={(1 - ring) * 0.8} />
          <circle cx={q[0]} cy={q[1]} r={10 * pop} fill="#fff" style={{ filter: `drop-shadow(0 0 10px ${col})` }} />
          {P.label ? <foreignObject x={q[0] - 200} y={q[1] + 18} width={400} height={60}>
            <div style={{ display: "flex", justifyContent: "center", opacity: clamp(pop * 1.5) }}>
              <div style={{ background: CHIP.bg, border: `2px solid ${col}99`, borderRadius: 12, padding: "5px 14px", color: "#fff", fontFamily: FONTS.sans,
                fontWeight: 700, fontSize: 26, whiteSpace: "nowrap", transform: `scale(${0.8 + 0.2 * pop})` }}>{P.label}</div>
            </div></foreignObject> : null}
        </g>;
      })}
    </svg>
  );
};
