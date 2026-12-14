#!/usr/bin/env python3
"""Lint a reel script against the measured reference envelope (playbook §1/§8).
Usage: python check_script.py guion.txt [--target 60] [--wps 2.85]
Reads plain narration text (one or many lines). Prints stats + warnings; exit code 0 always."""
import argparse, re, statistics, sys

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("file"); ap.add_argument("--target", type=float, default=60); ap.add_argument("--wps", type=float, default=2.85)
a = ap.parse_args()
try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass
text = open(a.file, encoding="utf-8").read().strip()
text = re.sub(r"\s+", " ", text)
sents = [s.strip() for s in re.split(r"(?<=[.?!…])\s+", text) if s.strip()]
words = text.split()
L = [len(s.split()) for s in sents]
dur = len(words) / a.wps
low = text.lower()
q = [s for s in sents if "?" in s]
turns = len(re.findall(r"\bpero\b", low))
cta = re.search(r"env[ií]a(selo|le)|comenta|coment(a|ario)s|s[ií]gueme|d[ií]melo|te leo|escribe", low)
nums = re.findall(r"\b\d[\d.,]*\b", text)
first_q_words = len(" ".join(sents[: next((i for i, s in enumerate(sents) if "?" in s), len(sents)) + 1]).split()) if q else None

warn = []
print(f"palabras {len(words)} · duración ~{dur:.0f} s a {a.wps} p/s (objetivo {a.target:.0f} s → {round(a.target * a.wps)} palabras)")
print(f"frases {len(sents)} · mediana {statistics.median(L):.0f} palabras · más larga {max(L)} · remates (≤3) {sum(1 for x in L if x <= 3)}")
print(f"preguntas {len(q)} · giros 'pero' {turns} · números {len(nums)} · CTA {'sí' if cta else 'NO'}")
if abs(dur - a.target) > a.target * 0.12: warn.append(f"duración {dur:.0f} s lejos del objetivo {a.target:.0f} s (ajusta ~{round(a.target * a.wps) - len(words):+d} palabras)")
if not (44 <= dur <= 100): warn.append("fuera del rango medido de las referencias (44–100 s típico)")
if statistics.median(L) > 13: warn.append("frases largas: mediana > 13 palabras (referencias: 10)")
for s, n in zip(sents, L):
    if n > 24: warn.append(f"frase de {n} palabras, pártela: «{s[:70]}…»")
if not any(x <= 3 for x in L): warn.append("sin remates cortos (1–3 palabras)")
if not q: warn.append("sin pregunta: el video debe decir en voz alta qué va a responder")
elif first_q_words and first_q_words / a.wps > 11: warn.append(f"la primera pregunta llega a ~{first_q_words / a.wps:.0f} s (debe llegar antes de 10 s)")
if turns == 0: warn.append("sin giro 'Pero…'")
if not cta: warn.append("sin CTA ligado al tema (envíaselo a… / comenta… / dímelo…)")
if len(sents[0].split()) > 18: warn.append("el gancho (1.ª frase) es largo: ≤ 18 palabras")
if re.match(r"(hola|bienvenid|en este v[ií]deo|hoy (te )?voy)", low): warn.append("empieza con saludo/presentación: arranca con el contenido")
if re.search(r"dale like y suscr", low) and not re.search(r"env[ií]a|comenta", low): warn.append("CTA genérico")
if not re.search(r"\bas[ií] que\b", low): warn.append("¿falta el cierre-callback ('Así que…') o un final en bucle?")
print("\n".join("⚠ " + w for w in warn) if warn else "✓ dentro del molde de las referencias")
