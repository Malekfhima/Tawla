#!/usr/bin/env python3
"""Enregistre une vraie voix, phrase par phrase, puis monte la vidéo.

  python3 enregistrer-voix.py            enregistrer au micro puis monter
  python3 enregistrer-voix.py --montage  monter des fichiers déjà enregistrés

Les prises vont dans voix/ : 01.wav … 14.wav. Des fichiers venus d'un téléphone
(01.m4a, 02.mp3, 03.ogg…) conviennent aussi avec --montage. Nécessite ffmpeg.
"""
import subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
TAKES = HERE / "voix"
SOURCE = HERE / "tawla-presentation.mp4"
OUTPUT = HERE / "tawla-presentation-voix-reelle.mp4"
LENGTH = 85
MAX_SPEEDUP = 1.15
# (début, fin au plus tard, texte)
LINES = [
    (0.5, 5.9, "ليلة السبت، والريستوران معبّي بالعباد."),
    (6.3, 12.8, "تشير للسرفور مرّة، زوز، ثلاثة... وإنت قاعد تستنّى."),
    (13.2, 18.8, "الورقة تضيع، والكوموند توصل غالطة. طلبت زوز، جاوك سبعة!"),
    (19.2, 24.9, "وفي الآخر، شكون خذا شنوّة؟ وقدّاش يخلّص كل واحد؟"),
    (25.1, 26.9, "يزّي من الدوّامة!"),
    (28.2, 32.8, "هاذي طاولة. الكوموند تمشي من طاولتك، طول للكوجينة."),
    (33.3, 38.8, "سكاني الكود إلّي على الطاولة. ما تنزّل حتّى أبليكاسيون."),
    (39.3, 46.8, "اختار على راحتك، بالعربي، بالفرنساوي، وإلّا بالإنقليزي. وتشوف شنوّة فيها كل ماكلة."),
    (47.3, 55.8, "ابعث، والكوجينة تشوف الكوموند في وقتها: جديدة، قاعدة تطيب، وإلّا حاضرة."),
    (56.3, 61.8, "وإنت في بلاصتك، تتبّع ماكلتك وين وصلت."),
    (62.2, 68.9, "تحبّ الماء، وإلّا السرفور؟ نقرة وتوصل. والحساب يتقسّم بيناتكم."),
    (69.2, 74.9, "ومولى المحلّ؟ كل شي قدّام عينيه."),
    (75.7, 79.2, "لا عياط، لا ورق، لا دوّامة."),
    (80.4, 84.6, "طاولة. سكاني، اطلب، واتهنّى."),
]


def run(*args):
    return subprocess.run(args, check=True, capture_output=True, text=True).stdout


def find(index):
    takes = [p for p in TAKES.glob(f"{index:02d}.*") if p.suffix.lower() in
             (".wav", ".m4a", ".mp3", ".ogg", ".opus", ".aac", ".flac", ".mp4")]
    return max(takes, key=lambda p: p.stat().st_mtime) if takes else None


def record():
    TAKES.mkdir(exist_ok=True)
    print("Un endroit calme, le micro à 15-20 cm. Parlez comme à un ami.\n")
    for i, (start, end, text) in enumerate(LINES, 1):
        if find(i) and input(f"{i:02d} existe déjà. La refaire ? (o/N) ").strip().lower() != "o":
            continue
        while True:
            print(f"\n[{i}/{len(LINES)}]  {end - start:.1f} s maximum\n\n    {text}\n")
            input("Entrée pour commencer… ")
            target = TAKES / f"{i:02d}.wav"
            rec = subprocess.Popen(
                ["ffmpeg", "-v", "error", "-y", "-f", "pulse", "-i", "default", "-ac", "1", "-ar", "48000", str(target)],
                stdin=subprocess.PIPE)
            input("● Enregistrement. Entrée pour arrêter… ")
            rec.communicate(b"q")
            subprocess.run(["ffplay", "-v", "error", "-nodisp", "-autoexit", str(target)])
            if input("Garder ? (O/n) ").strip().lower() != "n":
                break


def build():
    missing = [f"{i:02d}" for i in range(1, len(LINES) + 1) if not find(i)]
    if missing:
        sys.exit(f"Prises manquantes dans {TAKES} : {', '.join(missing)}")
    work = TAKES / ".montage"
    work.mkdir(exist_ok=True)
    trim = "silenceremove=start_periods=1:start_threshold=-42dB"
    inputs, graph = [], ""
    for i, (start, end, _) in enumerate(LINES, 1):
        clip = work / f"{i:02d}.wav"
        run("ffmpeg", "-v", "error", "-y", "-i", str(find(i)), "-af",
            f"highpass=f=80,afftdn=nf=-28,loudnorm=I=-18:TP=-3,{trim},areverse,{trim},areverse",
            "-ac", "1", "-ar", "44100", str(clip))
        length = float(run("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(clip)))
        speed = max(1, length / (end - start))
        if speed > MAX_SPEEDUP:
            print(f"⚠ {i:02d} dure {length:.1f} s pour {end - start:.1f} s : refaites-la plus vite, la fin peut chevaucher.")
            speed = MAX_SPEEDUP
        inputs += ["-i", str(clip)]
        graph += f"[{i}]atempo={speed:.4f},adelay={int(start * 1000)}[a{i}];"
    n = len(LINES)
    graph += "".join(f"[a{i}]" for i in range(1, n + 1))
    graph += (f"amix={n}:normalize=0:duration=longest,acompressor=threshold=-20dB:ratio=3:attack=5:release=120,"
              f"apad=whole_dur={LENGTH},atrim=0:{LENGTH},loudnorm=I=-16:TP=-2,aresample=44100,"
              "aformat=channel_layouts=stereo,asplit=2[v][k];[0:a]volume=0.6[m];"
              "[m][k]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=450[d];"
              "[v][d]amix=2:normalize=0,alimiter=limit=0.89:level=0[o]")
    run("ffmpeg", "-v", "error", "-y", "-i", str(SOURCE), *inputs, "-filter_complex", graph, "-map", "0:v", "-map", "[o]",
        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", str(LENGTH), "-movflags", "+faststart", str(OUTPUT))
    print(f"✓ {OUTPUT}")


if __name__ == "__main__":
    if "--montage" not in sys.argv:
        record()
    build()
