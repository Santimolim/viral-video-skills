# Visor — criterios del espectador

Reglas de un espectador habitual de vídeo corto vertical. Son heurísticas de oficio (patrones conocidos de retención en
TikTok / Reels / Shorts), no datos de plataforma: úsalas para razonar y nunca presentes sus números como medidos.

## 1. Gancho (0–3 s): prueba de "parar el scroll"
Puntúa cada punto 0–2 (total 10):
1. **Fotograma 0** — ¿hay ya un sujeto claro y algo en movimiento? Un fondo vacío, un título o un fundido = 0.
2. **Primer movimiento significativo antes de 0,3 s** — algo que se mueve *con intención* (no solo partículas).
3. **Primera palabra con contenido antes de 0,5 s** — sin saludo, sin "en este vídeo".
4. **Pregunta abierta antes de 3 s** — el espectador tiene que *querer* saber algo ("¿cómo que nació llorando?").
5. **Ruptura de patrón** — algo inesperado (contradicción, cambio brusco de luz o sonido, dato que choca).
Lectura: 8–10 se queda · 5–7 lo duda, decide en el segundo 3–5 · 0–4 desliza.
Además: ¿el gancho se entiende **sin sonido**? (muchos ven en silencio: el subtítulo y la imagen deben sostenerlo).

## 1b. Referencia medida: los ganchos de los favoritos del usuario (R16–R20, transcripciones whisper)
| | R16 anillos | R17 tinto | R18 velitas | R19 velitas | R20 magnitud 10 |
|---|---|---|---|---|---|
| primera palabra | 0,00 s | 0,00 s | 0,00 s | 0,00 s | 0,00 s |
| 1.ª frase | pregunta, 9 pal, fin 3,0 s | pregunta, 10 pal, 2,6 s | pregunta, 13 pal, 4,9 s | pregunta, 17 pal, 5,2 s | pregunta, 9 pal, 2,9 s |
| giro (2.ª frase) termina | 6,2 s | 7,5 s | 11,5 s | 8,9 s | 4,3 s («Nunca ha pasado.») |
| palabras en 0–3 s | 9 | 10 | 9 | 10 | 9 |
Los cinco abren con la pregunta del video en la primera frase («¿Qué pasaría si…?» / «¿Sabías/Sabes que…?») y el
sujeto ya encendido en pantalla. Un gancho que tarda más de ~5 s en plantear su pregunta, o que no la plantea, está por
debajo de lo que el usuario considera bueno: penalízalo en el punto 4 aunque la imagen sea bonita. `visor_prep.py` pone
la tabla «Gancho vs favoritos» en timeline.md y la hoja `hook_vs_refs.jpg`.

## 2. Las tres preguntas cada ~2 segundos
- **¿Qué hay de nuevo?** — información, imagen, emoción o sonido que no estaba hace 2 s.
- **¿Qué me prometen?** — una pregunta abierta todavía sin responder (el "loop" que tira hacia delante).
- **¿Por qué no me voy?** — si la respuesta es "porque ya llevo X segundos", te vas.
Nivel de interés (0–100) por tramo. Empieza en la nota del gancho × 10. Cada tramo sin novedad: −10 a −20. Cada
cumplimiento de promesa o giro: +10 a +25. Una promesa nueva justo cuando se cierra otra: mantiene.

## 3. Taxonomía de causas de abandono
| Código | Causa | Señales típicas |
|---|---|---|
| A1 | Arranque lento | voz tarda > 0,4 s, plano de ambiente, logo, título |
| A2 | Sin pregunta abierta | se cuenta el dato sin crear curiosidad |
| B1 | Plano demasiado largo | mismo encuadre > 4 s sin evento; `static` en timeline |
| B2 | Repetición visual | decorado ya visto sin nada nuevo; `repeat` (novedad < 0,12) |
| B3 | Movimiento sin significado | cosas moviéndose que no cuentan nada (bucles de baile, partículas) |
| B4 | Ilegible | subtítulo sobre fondo claro, texto pequeño, cartel que tapa caras, objeto que no se reconoce |
| B5 | Animación pobre | poses rígidas, personajes sin expresión, saltos raros |
| C1 | Desconexión audio-imagen | la voz dice X y se ve Y, o la imagen solo "decora" |
| C2 | Redundancia | cartel que repite literalmente lo que dice la voz y el subtítulo |
| D1 | Lista de datos | fechas / cifras encadenadas sin consecuencia emocional |
| D2 | Frase larga o abstracta | > 16 palabras, subordinadas, sustantivos abstractos sin imagen |
| D3 | Explicación innecesaria | se explica lo que ya se ve o se sabe |
| E1 | Voz plana | variación de tono < 1,5 semitonos en la frase, ritmo constante |
| E2 | Ritmo de voz | > 4,2 pal/s atropellado · < 1,6 pal/s arrastrado · pausas > 0,6 s sin motivo |
| E3 | Silencio / bajón sonoro | mezcla < −45 dBFS > 0,6 s sin intención, música que se corta |
| F1 | Final flojo | el cierre no responde al gancho, se alarga, termina en negro |
| F2 | Payoff tardío | la recompensa llega cuando la mayoría ya se fue |

## 4. Guion y narrativa
- **Gancho narrativo**: ¿la primera frase genera una pregunta concreta? Genérica ("Hoy te cuento…") = abandono.
- **Desarrollo**: cada frase debe aportar *información, emoción o contexto nuevo*. Marca las que no.
- **Ritmo**: frases de ~6–12 palabras; una frase-golpe corta cada pocas líneas; nada de repetir la idea.
- **Curiosidad**: cuenta las preguntas abiertas activas en cada momento. Cero preguntas abiertas = zona de abandono.
- **Progresión**: causa → consecuencia, no "y luego… y luego…". Las fechas solo funcionan si cada una cambia algo.
- **Conexión audiovisual**: lo dicho y lo visto deben ser la misma idea en el mismo segundo (±0,3 s en la palabra clave).
- **Lenguaje**: natural, hablado, concreto. Detecta frases artificiales, formales o difíciles de procesar a la primera.
- **Recompensa**: el cierre debe pagar la promesa del inicio y, si puede, enlazar con él (bucle).
- **Voz** (desde métricas + transcripción): pausas (dónde y cuánto), énfasis en la palabra clave, velocidad por frase,
  variación de tono, naturalidad. Si la voz es buena pero el texto no, dilo; si el texto es bueno y la voz lo aplana, dilo.
- **Reescritura**: conserva datos, intención, contexto y tono; mejora la *forma*. Prohibido acortar por acortar.
  Formato: «original» → «alternativa» · por qué retiene más.
- Si el problema es del guion y no del montaje, escríbelo explícitamente: **"Esto es del guion."**

## 5. Final
- ¿Se llega de forma natural (sin bajón en el último 25 %)?
- ¿Responde a la pregunta del gancho? ¿Hay una última imagen que se quede?
- ¿Bucle: la última frase/imagen enlaza con la primera?
- ¿El cierre dura lo justo (sin cola muerta, sin negro)?

## 6. Retención estimada (heurística)
Parte de la nota del gancho: 3 s ≈ 40 % + 5 % × nota (máx. 90 %). Después, cada punto de abandono grave resta
8–15 puntos a la curva, uno leve 3–6; una recompensa fuerte a mitad estabiliza. Presenta: 3 s · 25 % · 50 % · 75 % · final,
siempre etiquetado como **estimación del Visor**.

## 7. Qué NO cuenta para el Visor
Calidad técnica que el espectador no percibe, esfuerzo invertido, "está bien hecho". Solo cuenta lo que hace que
alguien siga mirando.
