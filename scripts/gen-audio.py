"""Génère les MP3 d'écoute avec Kokoro (TTS neuronal local, licence Apache 2.0).

Prérequis : pip install kokoro-onnx soundfile ; ffmpeg ;
modèles kokoro-v1.0.onnx et voices-v1.0.bin (releases GitHub de thewh1teagle/kokoro-onnx).
Usage : python scripts/gen-audio.py JOBS.json MODEL.onnx VOICES.bin
Incrémental : une unité dont les segments n'ont pas changé n'est pas régénérée.
Sortie : public/audio/<id>.mp3 (un fichier par unité, segments séparés par un silence)
         src/data/audio-manifest.json (voix + position de chaque segment).
"""
import json, os, subprocess, sys
import numpy as np
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'audio')
MANIFEST = os.path.join(ROOT, 'src', 'data', 'audio-manifest.json')
GAP = 0.45   # silence entre segments (s) : absorbe l'imprécision du seek MP3
SPEED = 0.95

def main(jobs_path, model, voices):
    jobs = json.load(open(jobs_path))
    old = json.load(open(MANIFEST)) if os.path.exists(MANIFEST) else {}
    kokoro = Kokoro(model, voices)
    os.makedirs(OUT, exist_ok=True)
    manifest = {}
    for n, job in enumerate(jobs, 1):
        uid, path = job['id'], os.path.join(OUT, f"{job['id']}.mp3")
        prev = old.get(uid)
        if prev and os.path.exists(path) and sorted(prev['seg']) == sorted(s['key'] for s in job['segs']):
            manifest[uid] = prev
            continue
        sr, chunks, seg, t = 24000, [], {}, GAP
        chunks.append(np.zeros(int(GAP * sr), dtype=np.float32))
        for s in job['segs']:
            audio, sr = kokoro.create(s['text'], voice=s['voice'], speed=SPEED, lang=s['lang'])
            audio = audio.astype(np.float32)
            dur = len(audio) / sr
            seg[s['key']] = [round(t, 3), round(t + dur, 3)]
            chunks += [audio, np.zeros(int(GAP * sr), dtype=np.float32)]
            t += dur + GAP
        pcm = np.concatenate(chunks)
        pcm = (np.clip(pcm / max(1e-6, np.abs(pcm).max()) * 0.89, -1, 1) * 32767).astype('<i2')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', '-',
                        '-codec:a', 'libmp3lame', '-b:a', '48k', path], input=pcm.tobytes(), check=True)
        manifest[uid] = {'v': job['v'], 'k': job['k'], 'seg': seg}
        print(f"[{n}/{len(jobs)}] {uid} {t:.1f}s", flush=True)
    for f in os.listdir(OUT):
        if f.endswith('.mp3') and f[:-4] not in manifest:
            os.remove(os.path.join(OUT, f))
    with open(MANIFEST, 'w') as fh:
        json.dump(manifest, fh, separators=(',', ':'), sort_keys=True)

if __name__ == '__main__':
    main(*sys.argv[1:4])
