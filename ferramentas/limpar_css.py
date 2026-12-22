"""Acha (e tira) o CSS que nunca vale em css/app.css.

Uso:  python ferramentas/limpar_css.py              mostra o que sobra
      python ferramentas/limpar_css.py --corrigir   tira do arquivo
      python ferramentas/limpar_css.py --verificar  sai com código 1 se sobrar algo (os testes rodam assim)

Só conta como sobra o que dá para provar, sem olhar a tela:
1. a regra de uma classe ou id que não aparece em nenhuma página, script ou gerador;
2. a propriedade que outra regra, mais abaixo e com o mesmo seletor, sempre substitui.
Uma regra dentro de @media só é substituída por outra na mesma @media ou fora de qualquer uma.
"""
import re, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CSS = RAIZ / 'css' / 'app.css'
# nomes montados em pedaços no código (ex.: 'ic-' + tipo): o começo basta para contar como usado
COBRE = {'background': ('background-color', 'background-image', 'background-position', 'background-size', 'background-repeat', 'background-clip', 'background-origin', 'background-attachment'),
         'padding': ('padding-top', 'padding-right', 'padding-bottom', 'padding-left'),
         'margin': ('margin-top', 'margin-right', 'margin-bottom', 'margin-left')}
# valores que um navegador antigo pode não entender: a regra de cima é o plano B e fica
NOVO = re.compile(r'\b\d*(?:dvh|svh|lvh|dvw|cqi|cqw)\b|color-mix|env\(|min\(|max\(|clamp\(|-webkit-|image-set|oklch|subgrid|\bclip\b')


def fontes():
    achar = lambda *p: [f for g in p for f in RAIZ.glob(g)]
    arqs = achar('*.html', '*/index.html', '*/*/index.html', 'js/*.js', 'ferramentas/*.py')
    return '\n'.join(f.read_text(encoding='utf-8') for f in arqs if f.name != 'limpar_css.py' and 'node_modules' not in f.parts)


def dividir(s, sep=','):
    """separa por vírgula só fora de parênteses e colchetes"""
    out, n, ini = [], 0, 0
    for i, c in enumerate(s):
        n += c in '([' ; n -= c in ')]'
        if c == sep and n == 0:
            out.append(s[ini:i]); ini = i + 1
    return out + [s[ini:]]


def regras(css):
    """lista de {sel, ctx, ini, fim, decls:[(prop, valor, importante, ini, fim)]}; comentários viram espaços"""
    limpo = re.sub(r'/\*.*?\*/', lambda m: re.sub(r'[^\n]', ' ', m.group()), css, flags=re.S)
    out, pilha, i, ini = [], [], 0, 0
    while i < len(limpo):
        c = limpo[i]
        if c in '"\'':
            i = limpo.index(c, i + 1)
        elif c == ';' :
            ini = i + 1
        elif c == '}':
            pilha.pop(); ini = i + 1
        elif c == '{':
            cab = limpo[ini:i].strip(); a = ini + len(limpo[ini:i]) - len(limpo[ini:i].lstrip())
            if cab.startswith('@') and not cab.startswith(('@font-face', '@page')):
                pilha.append(re.sub(r'\s+', ' ', cab)); ini = i + 1
            else:
                f = limpo.index('}', i)
                if not any(p.startswith('@keyframes') for p in pilha) and not cab.startswith('@'):
                    decls, p = [], i + 1
                    for d in dividir(limpo[i + 1:f], ';'):
                        if ':' in d:
                            prop, val = d.split(':', 1)
                            decls.append((prop.strip().lower() if not prop.strip().startswith('--') else prop.strip(), val.strip(), '!important' in val, p, p + len(d)))
                        p += len(d) + 1
                    sels = [re.sub(r'\s*([>+~])\s*', r'\1', re.sub(r'\s+', ' ', s.strip())) for s in dividir(cab)]
                    out.append({'sel': sels, 'ctx': tuple(pilha), 'ini': a, 'fim': f + 1, 'decls': decls})
                i = f; ini = f + 1
        i += 1
    return out


def sobras(css):
    R, fonte = regras(css), fontes()
    palavras = set(re.findall(r'[A-Za-z_][\w-]*', fonte))
    pedacos = set(re.findall(r'([A-Za-z_][\w-]*-)(?:\$\{|\'\s*\+|"\s*\+|\{)', fonte)) | set(re.findall(r'[\'" ]([a-z]{3,})(?:\$\{|\'\s*\+)', fonte))
    def usado(nome):
        return nome in palavras or any(nome.startswith(p) for p in pedacos)
    def morto(sel):  # o que está dentro de :not() não precisa existir
        s = re.sub(r':not\((?:[^()]|\([^()]*\))*\)', '', sel)
        s = re.sub(r':(?:is|where|has)\((?:[^()]|\([^()]*\))*\)', '', s)
        s = re.sub(r'\[[^\]]*\]', '', s)
        return [n for n in re.findall(r'[.#]([A-Za-z_][\w-]*)', s) if not usado(n)]
    nomes, mortas = set(), []
    for r in R:
        m = [morto(s) for s in r['sel']]
        r['vivos'] = [s for s, x in zip(r['sel'], m) if not x]
        for x in m: nomes.update(x)
        if not r['vivos']: mortas.append(r)
        r['morta'] = not r['vivos']
    # quem vem depois com o mesmo seletor: (seletor, propriedade) → [(contexto, importante)]
    depois, vencidas = {}, []
    for r in reversed(R):
        if r['morta']: continue
        for d in reversed(r['decls']):
            prop, val, imp, *_ = d
            if r['vivos'] and all(any((c == r['ctx'] or c == ()) and (i or not imp) for c, i in depois.get((s, prop), ())) for s in r['vivos']):
                vencidas.append((r, d))
        for prop, val, imp, *_ in r['decls']:
            if NOVO.search(val) or NOVO.search(prop): continue
            if any(':has(' in s for s in r['sel']) and len(r['sel']) > 1: continue
            for s in r['vivos']:
                for q in (prop, *COBRE.get(prop, ())):
                    depois.setdefault((s, q), []).append((r['ctx'], imp))
    return R, mortas, vencidas, nomes


def tirar(css, mortas, vencidas):
    cortes = [(r['ini'], r['fim']) for r in mortas]
    por = {}
    for r, d in vencidas: por.setdefault(id(r), (r, []))[1].append(d)
    for r, ds in por.values():
        if len(ds) == len(r['decls']): cortes.append((r['ini'], r['fim']))
        else:
            for d in ds:
                a, b = d[3], d[4]
                cortes.append((a, b + 1) if css[b] == ';' else (a, b))  # nunca encosta no corte vizinho
    for a, b in sorted(cortes, reverse=True): css = css[:a] + css[b:]
    css = re.sub(r'\{;+', '{', css); css = re.sub(r';;+', ';', css)
    while True:  # @media que ficou vazia sai junto
        novo = re.sub(r'@media[^{}]*\{\s*\}', '', css)
        if novo == css: break
        css = novo
    css = re.sub(r'[ \t]+\n', '\n', css)
    return re.sub(r'\n{3,}', '\n\n', css)


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    bruto = CSS.read_bytes().decode('utf-8'); crlf = '\r\n' in bruto; css = bruto.replace('\r\n', '\n')
    R, mortas, vencidas, nomes = sobras(css)
    if '--corrigir' in sys.argv:
        antes = len(css); vezes = 0
        while mortas or vencidas:
            css = tirar(css, mortas, vencidas); vezes += 1; R, mortas, vencidas, _ = sobras(css)
            if vezes > 9: break
        CSS.write_bytes((css.replace('\n', '\r\n') if crlf else css).encode('utf-8'))
        print(f'{antes} → {len(css)} caracteres, {len(R)} regras'); return
    linha = lambda p: css.count('\n', 0, p) + 1
    if '--verificar' not in sys.argv:
        print('classes e ids que ninguém usa:', ', '.join(sorted(nomes)) or 'nenhum')
        for r, d in vencidas[:20]: print(f"  linha {linha(d[3])}: {', '.join(r['sel'])[:70]} {{{d[0]}}} é trocada mais abaixo")
    print(f'{len(R)} regras: {len(mortas)} de coisas que não existem, {len(vencidas)} propriedades sempre substituídas.')
    if '--verificar' in sys.argv and (mortas or vencidas):
        print('Rode: python ferramentas/limpar_css.py --corrigir'); sys.exit(1)


if __name__ == '__main__':
    main()
