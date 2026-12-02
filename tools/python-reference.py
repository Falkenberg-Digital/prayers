"""Writes the fixtures for the front-end parity test (src/lib/engine/parity.spec.ts).

texts.json: sentences of the prayers plus every 11th line of the training scripts (420 in all).
python.json: their phonemes from the Python front end (eSpeak WASM build), plain and with the word list.
Run from prayers/ after changing the word list or the prayers:

    ../tiny-voca-de/.venv/bin/python tools/python-reference.py
"""
import json
import os
import sys
from pathlib import Path

os.environ["TINY_VOCA_ESPEAK"] = "wasm"
sys.argv = ["python-reference"]
sys.path.insert(0, str(Path(__file__).parent))
import speak_fixed as f  # noqa: E402
from upstream import ROOT, UPSTREAM, path  # noqa: E402

content = ROOT / "app/src/lib/content"
fixtures = ROOT / "app/src/lib/engine/fixtures"
texts = [
    "Am 3. Mai um 18:30 Uhr treffen wir uns, okay?", "Das kostet 12,50 € inkl. MwSt., d. h. ca. 15 %.",
    "Dr. Müller wohnt in der Hauptstr. 5, 2. Stock.", "Am 24.12.2026 ist Heiligabend.", "Es sind 1.250 km bis Rom!",
    "Er sagte: „Ich komme gleich…“ – und ging.", "Wie geht's dir?", "Moment, ich schau kurz nach.",
]
for prayer in sorted((content / "prayers").glob("*.txt")):
    for line in prayer.read_text(encoding="utf-8").splitlines():
        line = f.SETTINGS.sub("", line, count=1).replace("|", " ")
        texts += [s for s in f.infer.sentences(line) if s not in texts]
lines = [json.loads(l) for l in (UPSTREAM / "voice-design/scripts.jsonl").read_text(encoding="utf-8").splitlines() if l]
for i in range(0, len(lines), 11):
    if len(texts) >= 420:
        break
    texts.append(lines[i]["written"])

f.infer.load_model(path("weights/tiny-voca-de.pt"))
out = {"plain": [], "lexicon": []}
for t in texts:
    try:
        p = f.infer.phonemize(t)
        out["plain"].append([list(p.symbols), list(p.stress)])
    except Exception:
        out["plain"].append(None)
f.load_lexicon(content / "lexicon.txt")
for t in texts:
    try:
        p = f.phonemize_fixed(t)
        out["lexicon"].append([list(p.symbols), list(p.stress)])
    except Exception:
        out["lexicon"].append(None)
fixtures.mkdir(parents=True, exist_ok=True)
(fixtures / "texts.json").write_text(json.dumps(texts, ensure_ascii=False), encoding="utf-8")
(fixtures / "python.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
print(f"wrote {len(texts)} texts to {fixtures}")
