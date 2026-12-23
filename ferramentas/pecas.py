"""Peças comuns: confere (e corrige) os tamanhos de letra e os cantos do app.

Regra (DESIGN.md, "Peças comuns"):
  - oito letras: 13, 15, 17, 20, 28, 36, 48 e 64px. Títulos que crescem com a tela (clamp, vw) ficam de fora, e também o que é
    parte de um desenho: menos de 12px (nome na tecla, barra de baixo do celular) ou mais de 72px;
  - quatro cantos: 8, 12, 20px e a pílula (999px). O círculo (50%), o canto reto e o fio de até 4px também valem; de 29px para
    cima é a moldura de um desenho (o celular do Início).
Vale para os estilos das telas. O Início (css/inicio.css, css/entrada.css) é uma cena, com medidas próprias.

Uso:
  python ferramentas/pecas.py              mostra o que está fora
  python ferramentas/pecas.py --corrigir   leva cada valor ao mais próximo da regra
  python ferramentas/pecas.py --verificar  sai com erro se houver valor fora (os testes usam)
"""
import re, sys
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ARQUIVOS = [RAIZ / 'css' / f'{n}.css' for n in ('app', 'tocar', 'teclas', 'mapas', 'salas', 'listas', 'eco', 'cenas', 'teoria')]
LETRAS, CANTOS = (13, 15, 17, 20, 28, 36, 48, 64), (8, 12, 20)
VALOR = r'(\d*\.?\d+)(px|rem)'
LETRA = re.compile(r'(?<![\w-])(font-size:\s*)' + VALOR + r'(?=\s*[;}!])|(?<![\w-])(font:[^;{}(]*?\s)' + VALOR + r'(?=[/\s])')
CANTO = re.compile(r'(?<![\w-])(border-(?:(?:top|bottom)-(?:left|right)-)?radius:\s*)([^;}!]+)')


def letra(px):
    if px < 12 or px > 72: return px
    for teto, v in ((14, 13), (16, 15), (18.6, 17), (23.9, 20), (31, 28), (41, 36), (56, 48)):
        if px < teto: return v
    return 64


def canto(px):
    if px <= 4 or px >= 29 and px < 99: return px
    if px >= 99: return 999
    return 8 if px <= 10 else 12 if px <= 16 else 20


def percorrer(texto, corrigir=False):
    fora = Counter()
    def t_letra(m):
        ini, n, un = (m.group(1), m.group(2), m.group(3)) if m.group(1) else (m.group(4), m.group(5), m.group(6))
        px = float(n) * (16 if un == 'rem' else 1); v = letra(px)
        if v == px: return m.group(0)
        fora[f'letra {px:g}'] += 1
        return f'{ini}{v}px' if corrigir else m.group(0)
    def t_canto(m):
        def um(x):
            px = float(x.group(1)); v = canto(px)
            if v != px: fora[f'canto {px:g}'] += 1
            return f'{v:g}px' if corrigir else x.group(0)
        return m.group(1) + re.sub(r'(?<![\w.])(\d+(?:\.\d+)?)px', um, m.group(2))
    return CANTO.sub(t_canto, LETRA.sub(t_letra, texto)), fora


def main():
    if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
    corrigir, total = '--corrigir' in sys.argv, Counter()
    for arq in ARQUIVOS:
        antes = arq.read_bytes().decode('utf-8'); novo, fora = percorrer(antes, corrigir); total.update(fora)
        if fora: print(f'{arq.relative_to(RAIZ)}: {sum(fora.values())} valores fora das peças comuns' + (' (corrigidos)' if corrigir else ''))
        if corrigir and novo != antes: arq.write_bytes(novo.encode('utf-8'))
    if not total: print('Letras e cantos seguem as peças comuns.'); return
    print('mais comuns: ' + ', '.join(f'{k}px ×{n}' for k, n in total.most_common(14)))
    if '--verificar' in sys.argv: print('Rode: python ferramentas/pecas.py --corrigir'); sys.exit(1)


if __name__ == '__main__':
    main()
