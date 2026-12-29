#!/usr/bin/env python3
"""Lint a reel script against the measured reference envelope (playbook §1/§8) and the favourites' devices (R16-R20).
Usage: python check_script.py guion.txt [--target 60] [--wps 2.85] [--spain] [--json]
Reads plain narration text (one or many lines). Prints stats + warnings + "favourites" checks; exit code 0 always.
"""
import argparse, json, re, statistics, sys

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("file"); ap.add_argument("--target", type=float, default=60); ap.add_argument("--wps", type=float, default=2.85)
ap.add_argument("--spain", action="store_true", help="the audience is Spain (skip the Latin-American dialect check)")
ap.add_argument("--json", action="store_true", help="print a JSON report instead of text")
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

NUMW = (r"(?:cero|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieci\w+|veinte|veinti\w+|"
        r"treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa|cien|ciento|doscient\w+|trescient\w+|cuatrocient\w+|quinient\w+|"
        r"seiscient\w+|setecient\w+|ochocient\w+|novecient\w+|mil|millón|millones|billón|billones|medio|mitad|tercio|cuarto)")
NUM_RE = re.compile(r"\b(\d[\d.,]*|" + NUMW + r")\b", re.I)
SCALE_RE = re.compile(r"\b(como|igual que|lo mismo que|más que|menos que|veces|equivale|es decir|del tamaño|tan (alto|grande|largo|rápido)|"
                      r"tercio|mitad|vuelta|cada|por segundo|por hora|al día|al año|cabría|caben|juntar|apilad|en fila|uno detrás)\b", re.I)
q = [s for s in sents if "?" in s]
turns = len(re.findall(r"\bpero\b", low))
cta = re.search(r"env[ií]a(selo|le)|m[aá]nd(a|á)selo|comparte|comenta|coment(a|ario)s|s[ií]gueme|d[ií]melo|te leo|escribe|cu[eé]ntame", low)
first_q_words = len(" ".join(sents[: next((i for i, s in enumerate(sents) if "?" in s), len(sents)) + 1]).split()) if q else None
YEAR = re.compile(r"\b(1[5-9]\d\d|20\d\d)\b")
num_sents = [i for i, s in enumerate(sents) if i > 0 and NUM_RE.search(YEAR.sub("", s))]  # the hook and bare years need no scale
nums = sum(len(NUM_RE.findall(s)) for s in sents)

warn, info, fav = [], [], []
stats = [f"palabras {len(words)} · duración ~{dur:.0f} s a {a.wps} p/s (objetivo {a.target:.0f} s → {round(a.target * a.wps)} palabras)",
         f"frases {len(sents)} · mediana {statistics.median(L):.0f} palabras · más larga {max(L)} · remates (≤3) {sum(1 for x in L if x <= 3)}",
         f"preguntas {len(q)} · giros 'pero' {turns} · números {nums} (en cifras o letras) · CTA {'sí' if cta else 'NO'}"]
if abs(dur - a.target) > a.target * 0.12: warn.append(f"duración {dur:.0f} s lejos del objetivo {a.target:.0f} s (ajusta ~{round(a.target * a.wps) - len(words):+d} palabras)")
if not (44 <= dur <= 100):
    (info if a.target < 44 or a.target > 100 else warn).append("fuera del rango medido de las referencias (44–100 s típico)")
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
# every number needs an everyday scale within the next two sentences (playbook §3)
for i in num_sents:
    ctx = " ".join(sents[i:i + 3])
    if not SCALE_RE.search(ctx):
        warn.append(f"número sin escala cotidiana cerca: «{sents[i][:60]}» (añade un 'como…', 'veces', 'un tercio de…')")
        break
if not a.spain:
    sp = re.findall(r"\b(m[oó]vil|coger|coge|vale|ordenador|vosotros|tío|guay|coche|zumo|patata)\b", low)
    if sp: warn.append(f"palabras de España ({', '.join(sorted(set(sp)))}): el público por defecto es latinoamericano (celular, carro, plata, ustedes)")

# devices of the user's favourites (style bible §0b.9-10, playbook §5-6)
hook = sents[0].lower()
if re.match(r"¿?\s*(sab[ií]as|sabes) qu[eé]", hook): fav.append("✓ gancho '¿Sabías/Sabes que…?'")
elif re.match(r"¿?\s*qu[eé] pasar[ií]a si", hook): fav.append("✓ gancho '¿Qué pasaría si…?'")
elif re.match(r"si\b", hook): fav.append("✓ gancho condicional ('Si…') con giro")
else: fav.append("· gancho de otro tipo (los favoritos abren con '¿Sabías que…?' o '¿Qué pasaría si…?')")
if len(sents) > 1 and (len(sents[1].split()) <= 8 or re.match(r"(y ni|nunca|pero|no es)", sents[1].lower())): fav.append("✓ giro corto en la 2.ª frase")
else: fav.append("· la 2.ª frase no gira (favoritos: «Nunca ha pasado.», «Y ni los colombianos…»)")
if re.search(r"\bno es\b[^.?!]{1,80}[.?!,]?\s*\bes que\b", low): fav.append("✓ cierre que reencuadra ('No es (que)… Es que…')")
else: fav.append("· sin reencuadre final ('no es que…, es que…'): R17 y R20 cierran así")
share = re.search(r"env[ií]aselo a (quien|ese|esa|tu|alguien)\b[^.?!]{3,}", low)
ask = re.search(r"(cu[eé]ntame|d[ií]melo|comenta|te leo)[^.]*|¿[^?]*(tu|tuya|tuyo|eres|quieres)[^?]*\?\s*$", low)
if share and ask: fav.append("✓ CTA de identidad doble: enviar a alguien concreto + pregunta personal")
elif share: fav.append("· CTA de envío sin pregunta personal (los favoritos añaden «¿de qué color/país…?»)")
elif ask: fav.append("✓ CTA de pregunta personal (como R20: «¿Qué otra catástrofe quieres ver? Dímelo en comentarios.»)")
else: fav.append("· sin «Envíaselo a quien [hábito concreto]» ni pregunta personal (3 de 4 favoritos envían, los 4 preguntan)")

if a.json:
    print(json.dumps({"words": len(words), "seconds": round(dur, 1), "sentences": len(sents), "questions": len(q), "turns": turns,
                      "numbers": nums, "cta": bool(cta), "warnings": warn, "info": info, "favourites": fav}, ensure_ascii=False, indent=1))
else:
    print("\n".join(stats))
    print("\n".join("⚠ " + w for w in warn) if warn else "✓ dentro del molde de las referencias")
    for x in info: print("ℹ " + x)
    print("— recursos de los favoritos (R16–R20):")
    print("\n".join("  " + x for x in fav))
