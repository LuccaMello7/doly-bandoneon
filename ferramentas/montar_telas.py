"""Monta os vídeos de "O que tem dentro" (página inicial) com os quadros de ferramentas/gravar_telas.js.
Saem em imagens/telas/<idioma>/<nome>.mp4 (sem som), com uma capa .webp de cada um. Uso: python ferramentas/montar_telas.py [pt es en] [aula mapas…]   (sem nomes, todas as gravações que houver)"""
import subprocess, sys, tempfile
from pathlib import Path
import imageio_ffmpeg
from PIL import Image

RAIZ, QUADROS, FFMPEG = Path(__file__).resolve().parent.parent, Path(tempfile.gettempdir()) / 'bandoly-telas', imageio_ffmpeg.get_ffmpeg_exe()


def main():
    feitos = []
    linguas = [a for a in sys.argv[1:] if len(a) == 2] or ['pt', 'es', 'en']
    nomes = [a for a in sys.argv[1:] if len(a) > 2]
    for lingua in linguas:
        saida = RAIZ / 'imagens' / 'telas' / lingua
        saida.mkdir(parents=True, exist_ok=True)
        for d in sorted((QUADROS / lingua).iterdir()):
            if nomes and d.name not in nomes: continue
            alvo = saida / f'{d.name}.mp4'
            corte = ['-t', '6.2'] if d.name == 'aula' else []
            feitos.append((alvo, subprocess.Popen([FFMPEG, '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', str(d / 'lista.txt'),
                '-vf', 'fps=30,scale=546:1092', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p',
                '-movflags', '+faststart', '-an', *corte, str(alvo)])))
    for alvo, p in feitos:
        p.wait()
        capa(alvo)
        print(alvo.relative_to(RAIZ), alvo.stat().st_size // 1024, 'KB')


def capa(video):
    png = video.with_suffix('.png')
    subprocess.run([FFMPEG, '-y', '-loglevel', 'error', '-i', str(video), '-frames:v', '1', str(png)], check=True)
    Image.open(png).convert('RGB').save(video.with_suffix('.webp'), quality=70, method=6)
    png.unlink()


if __name__ == '__main__':
    main()
