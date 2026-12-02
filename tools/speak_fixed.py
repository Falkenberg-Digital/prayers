"""tiny-voca-speak with pronunciation fixes the text front end can't express.

Write | in the text where the voice should take a breath (after a comma);
it pauses there for --break-pause seconds. Commas alone get no extra pause.

A line may start with {pause=0.8 speed=0.9 range=0.4}: silence in seconds before it,
a speed factor for that line only (multiplied with --speed), and range=
for its pitch movement (replaces --pitch-range).

Words listed in a lexicon file (default: the app's word list, app/src/lib/content/lexicon.txt,
or --lexicon) are spoken with the phonemes and stress given there instead of eSpeak's.
Run from prayers/ with the Python environment of tiny-voca-de (see upstream.py):

    ../tiny-voca-de/.venv/bin/python tools/speak_fixed.py --voice DE-F \
        --text-file app/src/lib/content/prayers/ave-maria.txt --output out/ave-maria-DE-F.wav

--timings out/x.json (or .vtt) also writes when each word is spoken, in the format of
docs/specs/word-timings.md, for highlighting the text while it plays.
"""
import argparse
import json
import re
from pathlib import Path

import soundfile as sf
import torch

import tiny_voca.infer as infer
import tiny_voca.text as text

from upstream import ROOT, path as upstream_path

STRESS_MARKS = {"ˈ": 1, "ˌ": 2}
LEXICON = {}  # lowercase word -> [(phone, stress), ...]
_phonemize = infer.phonemize
_pattern = None


def load_lexicon(path):
    """Read 'word  p h o n eˈ s' lines; checks every phone against the model."""
    global _pattern
    for number, line in enumerate(Path(path).read_text(encoding="utf-8").splitlines(), 1):
        line = line.split("#", 1)[0].strip()
        if not line:
            continue
        word, *phones = line.split()
        entry = []
        for phone in phones:
            level = STRESS_MARKS.get(phone[-1], 0)
            phone = phone.rstrip("ˈˌ")
            if phone not in text.SYMBOL_TO_ID:
                raise ValueError(f"{path}:{number}: {phone!r} is not in the model's phoneme inventory")
            entry.append((phone, level))
        LEXICON[word.lower()] = entry
    if LEXICON:
        words = sorted(LEXICON, key=len, reverse=True)
        _pattern = re.compile(r"(?<!\w)(" + "|".join(map(re.escape, words)) + r")(?!\w)", re.IGNORECASE)


def _piece(part):
    """Phones of a stretch of text without BOS/EOS; punctuation-only text keeps its marks."""
    try:
        p = _phonemize(part)
        return list(zip(p.symbols[1:-1], p.stress[1:-1])), list(p.unknown)
    except text.NothingToPronounce:
        return [(c, 0) for c in part if c in text.SYMBOL_TO_ID and c in text.PUNCTUATION], []


def trim_breath(wave, rate, fade=0.02):
    """Remove the exhale the model adds after a phrase. Per 10 ms frame:
    loudness relative to the loudest frame, and noisiness (zero-crossing rate).
    If only quiet (< 6 %) noise follows the last voiced frame, the phrase ends
    on a voiced sound (Amen, dir) and that noise is breath: fade out there.
    Otherwise the noise is a final consonant (Todes, Jesus) and only the part
    under 1.5 % is faded. The length stays the same."""
    frame = int(0.01 * rate)
    count = len(wave) // frame
    if count < 3:
        return wave
    frames = wave[:count * frame].reshape(count, frame)
    rms = frames.pow(2).mean(1).sqrt()
    rms = rms / rms.max().clamp_min(1e-9)
    zcr = (frames.sign().diff(dim=1).abs() / 2).mean(1)
    audible = (rms > 0.015).nonzero()
    if not len(audible):
        return wave
    end = int(audible[-1]) + 1
    voiced = ((zcr < 0.08) & (rms > 0.05)).nonzero()
    if len(voiced):
        last_voiced = int(voiced[-1]) + 1
        if last_voiced < end and bool((rms[last_voiced:end] < 0.06).all()):
            end = last_voiced
    end *= frame
    steps = min(int(fade * rate), len(wave) - end)
    out = wave.clone()
    out[end:end + steps] *= torch.linspace(1, 0, steps)
    out[end + steps:] = 0
    return out


# --- word timings (the same rules as web/src/timing.js) ---
FORMAT = "tiny-voca-de word timings 1"
WORD = re.compile(r"[^\W_]+(?:['’-][^\W_]+)*")
SETTINGS = re.compile(r"\s*\{[^}]*\}\s*")
BREAKS = {"<bos>", "<eos>", "<sp>", "<pad>", *text.PUNCTUATION}
DURATIONS = []  # frames per token of every utterance the model spoke, in order
_voice = infer._voice


def _voice_recorded(*args, **kwargs):
    wave, details = _voice(*args, **kwargs)
    DURATIONS.append(details["durations"][0].tolist())
    return wave, details


infer._voice = _voice_recorded


def markup_words(markup):
    """The written words with their character offsets; {..} settings are not words."""
    words, at = [], 0
    for line in markup.split("\n"):
        m = SETTINGS.match(line)
        skip = m.end() if m else 0
        words += [(w.group(0), at + skip + w.start(), at + skip + w.end()) for w in WORD.finditer(line[skip:])]
        at += len(line) + 1
    return words


def spoken_words(symbols, durations, hop):
    """[(start, end)] in samples of the words of one utterance."""
    words, t, inside = [], 0, False
    for s, d in zip(symbols, durations):
        if s in BREAKS:
            inside = False
        elif inside:
            words[-1][1] = t + d * hop
        else:
            words.append([t, t + d * hop])
            inside = True
        t += d * hop
    return words


def spread(n, spoken):
    """n written words over the spoken words: one to one when the counts agree, else evenly."""
    g = len(spoken)
    if not n or not g:
        return []

    def at(x, end):
        if end and x == int(x) and x > 0:
            return spoken[int(x) - 1][1]
        k = min(int(x), g - 1)
        start, stop = spoken[k]
        return start + min(x - k, 1) * (stop - start)
    return [(at(i * g / n, False), at((i + 1) * g / n, True)) for i in range(n)]


def stamp(s):
    ms = round(s * 1000)
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d}.{ms % 1000:03d}"


def timings_vtt(t):
    cues = []
    for w in t["words"]:
        if not cues or cues[-1][0] != w["phrase"]:
            cues.append((w["phrase"], []))
        cues[-1][1].append(w)
    lines = ["WEBVTT", "", "NOTE AI-generated speech (tiny-voca-de). Word times in <…> tags.", ""]
    for n, (_, words) in enumerate(cues, 1):
        out, at = "", words[0]["from"]
        for w in words:
            out += t["text"][at:w["from"]] + ("" if w is words[0] else f"<{stamp(w['start'])}>") + t["text"][w["from"]:w["to"]]
            at = w["to"]
        out += re.match(r"[^\s\w|{]*", t["text"][at:]).group(0)
        out = re.sub(r"\s*\n\s*(\{[^}]*\}\s*)?", " ", re.sub(r"\s*\|\s*", " ", out)).strip()
        lines += [str(n), f"{stamp(words[0]['start'])} --> {stamp(words[-1]['end'])}", out, ""]
    return "\n".join(lines)


PLACEHOLDER = "Zebrafink"  # stand-in word; eSpeak reads it the same in any context


def phonemize_fixed(piece):
    if _pattern is None or not _pattern.search(piece):
        return _phonemize(piece)
    words = [m.group(0).lower() for m in _pattern.finditer(piece)]
    # Let eSpeak read the whole sentence with a stand-in word, so the stress
    # of the other words stays as it is, then swap in the listed phonemes.
    p = _phonemize(_pattern.sub(PLACEHOLDER, piece))
    mark = _phonemize(PLACEHOLDER).symbols[1:-1]
    units, i, found = [], 0, iter(words)
    symbols = p.symbols
    while i < len(symbols):
        if symbols[i:i + len(mark)] == mark:
            word = next(found, None)
            if word is None:
                break
            units += LEXICON[word]
            i += len(mark)
        else:
            units.append((symbols[i], p.stress[i]))
            i += 1
    if next(found, None) is not None or i < len(symbols):
        return _spliced(piece)  # the stand-in did not come back cleanly
    return _build(units, p.unknown)


def _build(units, unknown):
    symbols = tuple(s for s, _ in units)
    return text.Phonemized(symbols, tuple(text.SYMBOL_TO_ID[s] for s in symbols), tuple(l for _, l in units), tuple(unknown))


def _spliced(piece):
    """Fallback: phonemize the text between listed words on its own and join."""
    units, unknown, last = [], [], 0
    segments = []
    for m in _pattern.finditer(piece):
        segments.append(("text", piece[last:m.start()]))
        segments.append(("word", m.group(0)))
        last = m.end()
    segments.append(("text", piece[last:]))
    for kind, part in segments:
        if kind == "word":
            phones = LEXICON[part.lower()]
        elif part.strip():
            phones, more = _piece(part)
            unknown += more
        else:
            continue
        if not phones:
            continue
        # A space between two words; none next to punctuation.
        if units and units[-1][0] not in text.PUNCTUATION and phones[0][0] not in text.PUNCTUATION:
            units.append(("<sp>", 0))
        units += phones
    return _build([("<bos>", 0)] + units + [("<eos>", 0)], unknown)


infer.phonemize = phonemize_fixed

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--checkpoint", help="default: the pinned weights/tiny-voca-de.pt of tiny-voca-de")
    ap.add_argument("--voice", default="DE-F")
    ap.add_argument("--text")
    ap.add_argument("--text-file")
    ap.add_argument("--output", required=True)
    ap.add_argument("--speed", type=float, default=0.8)
    ap.add_argument("--pitch-shift", type=float, default=0.0)
    ap.add_argument("--pitch-range", type=float, default=0.7)
    ap.add_argument("--break-pause", type=float, default=0.3, help="silence at a | breath mark in the text (seconds)")
    ap.add_argument("--sentence-pause", type=float, default=0.5, help="extra silence after . ! ? (seconds)")
    ap.add_argument("--keep-breath", action="store_true", help="keep the exhale after each phrase")
    ap.add_argument("--lexicon", default=str(ROOT / "app/src/lib/content/lexicon.txt"))
    ap.add_argument("--timings", help="also write word timings: a .json file (for highlighting) or .vtt subtitles")
    a = ap.parse_args()
    content = a.text if a.text else open(a.text_file, encoding="utf-8").read()
    model = infer.load_model(a.checkpoint or upstream_path("weights/tiny-voca-de.pt"))
    if a.lexicon and Path(a.lexicon).exists():
        load_lexicon(a.lexicon)
    rate = model.config.sample_rate
    # Group lines into chunks; a line with {..} settings starts its own chunk.
    chunks = []
    for line in content.splitlines():
        m = re.match(r"\s*\{([^}]*)\}\s*(.*)", line)
        if m:
            opts = dict(kv.split("=") for kv in m.group(1).split())
            chunks.append([float(opts.get("pause", 0)), float(opts.get("speed", 1)), m.group(2), opts.get("range")])
        elif chunks and chunks[-1][1] == 1 and chunks[-1][0] == 0 or (chunks and not line.strip()):
            chunks[-1][2] += "\n" + line
        else:
            chunks.append([0.0, 1.0, line, None])
    waves, timed, length, index, phrase_no = [], [], 0, 0, 0
    hop = model.config.hop
    for pause, factor, chunk, line_range in chunks:
        if not chunk.strip():
            continue
        if pause:
            waves.append(torch.zeros(int(pause * rate)))
            length += len(waves[-1])
        if a.break_pause or a.sentence_pause:
            # Whole sentences, cut only at | breath marks (put them after a comma, so the melody stays open).
            phrases = []
            for sentence in infer.sentences(chunk):
                parts = [x.strip() for x in sentence.split("|") if x.strip()]
                # A breath without a mark gets a comma, so the voice doesn't fall as at a sentence end.
                phrases += [(x if x[-1] in ",;:" else x + ",", a.break_pause) for x in parts[:-1]]
                phrases += [(parts[-1], a.sentence_pause)]
        else:
            phrases = [(chunk.replace("|", " "), 0.0)]
        for phrase, after in phrases:
            DURATIONS.clear()
            wave, spoken = infer.speak_text(model, phrase, a.voice, a.speed * factor, a.pitch_shift,
                                            pitch_range=float(line_range) if line_range else a.pitch_range, peak=None)
            words, at = [], 0
            for p, d in zip(spoken, DURATIONS):
                words += [(at + s, at + e) for s, e in spoken_words(p.symbols, d, hop)]
                at += sum(d) * hop
            n = len(WORD.findall(phrase.replace("|", " ")))
            timed += [dict(i=index + k, start=(length + s) / rate, end=(length + e) / rate, phrase=phrase_no)
                      for k, (s, e) in enumerate(spread(n, words))]
            index += n
            phrase_no += 1
            waves.append(trim_breath(wave, rate) if not a.keep_breath else wave)
            length += len(waves[-1])
            if after:
                waves.append(torch.zeros(int(after * rate)))
                length += len(waves[-1])
            for p in spoken:
                print(" ".join(f"{s}{'ˈ' if st == 1 else 'ˌ' if st == 2 else ''}" for s, st in zip(p.symbols, p.stress)))
    wave = infer.limit_peak(torch.cat(waves))
    sf.write(a.output, wave.numpy(), rate, subtype="FLOAT")
    print(f"Saved {len(wave) / rate:.2f}s to {a.output}")
    if a.timings:
        written = markup_words(content)
        t = {"format": FORMAT, "audio": Path(a.output).name, "duration": round(len(wave) / rate, 3), "text": content,
             "words": [dict(i=w["i"], word=written[w["i"]][0], **{"from": written[w["i"]][1], "to": written[w["i"]][2]},
                            start=round(w["start"], 3), end=round(w["end"], 3), phrase=w["phrase"]) for w in timed]}
        Path(a.timings).write_text(timings_vtt(t) if a.timings.endswith(".vtt") else json.dumps(t, ensure_ascii=False, indent=1),
                                   encoding="utf-8")
        print(f"Saved {len(timed)} word timings to {a.timings}")
