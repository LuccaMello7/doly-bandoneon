"""Gera a página do índice de estudos, nos três idiomas: indice/, es/indice/ e en/indice/.

Uso:  python ferramentas/gerar_indice.py              (gera as páginas e atualiza o sitemap.xml)
      python ferramentas/gerar_indice.py --verificar  (só confere se estão atualizadas)

Por quê: no app o índice é montado pelo JavaScript (js/indice.js). Aqui ele vira uma lista de links que o Google lê e
que leva às páginas de cada lição, tópico de teoria e consulta; exercícios e músicas abrem no app, em #ir-<estudo>.

De onde vem o conteúdo: a lista INDICE e os caminhos IND_MUSICAS de js/indice.js (um estudo por linha), com a tradução
de js/i18n-textos.js. O modelo da página é o mesmo das lições (ferramentas/gerar_licoes.py).
"""
import html, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gerar_licoes as gl
import gerar_teoria as gt
from extrair_textos import IGUAIS

RAIZ = gl.RAIZ
PASTA = 'indice'
LANGS = gl.LANGS
CABECALHO = '<!-- Gerado por ferramentas/gerar_indice.py a partir de js/indice.js. Não edite à mão. -->\n'

TEXTOS = {
'pt': dict(titulo='Índice de estudos de bandoneon', seo='O que estudar no bandoneon: índice de estudos | BanDoly',
    desc='O que estudar no bandoneon, por assunto: primeiros botões, fole, mão esquerda, leitura, ritmo, escalas, acordes e repertório. {n} estudos grátis.',
    intro='São {n} estudos grátis em {a} assuntos, do primeiro botão a um tango inteiro. No app, o índice é um fole: cada prega se abre com algo para experimentar e se acende com o que você já estudou.',
    abrir='Abrir o índice no app', caminhos='O caminho até cada música', caminhos_d='O que a partitura de cada música pede, na ordem em que vale a pena estudar.'),
'es': dict(titulo='Índice de estudios de bandoneón', seo='Qué estudiar en el bandoneón: índice de estudios | BanDoly',
    desc='Qué estudiar en el bandoneón, por tema: primeros botones, fuelle, mano izquierda, lectura, ritmo, escalas, acordes y repertorio. {n} estudios gratis.',
    intro='Son {n} estudios gratis en {a} temas, del primer botón a un tango entero. En la app, el índice es un fuelle: cada pliegue se abre con algo para probar y se enciende con lo que ya estudiaste.',
    abrir='Abrir el índice en la app', caminhos='El camino hasta cada música', caminhos_d='Lo que pide la partitura de cada música, en el orden en que conviene estudiarlo.'),
'en': dict(titulo='Bandoneon study index', seo='What to study on the bandoneon: study index | BanDoly',
    desc='What to study on the bandoneon, by subject: first buttons, bellows, left hand, reading, rhythm, scales, chords and repertoire. {n} free studies.',
    intro='{n} free studies in {a} subjects, from the first button to a whole tango. In the app, the index is a bellows: each fold opens with something to try and lights up with what you have already studied.',
    abrir='Open the index in the app', caminhos='The route to each tune', caminhos_d='What the score of each tune asks for, in the order worth studying it.'),
}


def carregar():
    """Os assuntos, com os estudos de cada um, e os caminhos até as músicas."""
    js = (RAIZ / 'js' / 'indice.js').read_text(encoding='utf-8')
    S = r"'((?:[^'\\]|\\.)*)'"
    assuntos, musicas = [], []
    for linha in js[js.index('const INDICE = ['):js.index('const IND_GRUPOS')].split('\n'):
        m = re.match(r"\{id:" + S + r", t:" + S + r", d:" + S + r", itens:\[", linha)
        if m: assuntos.append({'id': m.group(1), 't': m.group(2), 'd': m.group(3), 'itens': []}); continue
        m = re.match(r"\s+\[" + ', '.join([S] * 6) + r"\],$", linha)
        if m:
            grupo, tipo, alvo, titulo, onde, _ = m.groups()
            assuntos[-1]['itens'].append({'id': f"{tipo}-{alvo.replace('/', '')}", 'grupo': grupo, 'tipo': tipo, 'alvo': alvo, 't': titulo, 'onde': onde}); continue
        m = re.match(r"\s+\{id:" + S + r", t:" + S + r", paradas:\[(.*)\]\},$", linha)
        if m: musicas.append({'id': m.group(1), 't': m.group(2), 'paradas': re.findall(S, m.group(3)) + ['mel-' + m.group(1)]})
    ordem = [x['id'] for a in assuntos for x in a['itens']]
    if len(assuntos) != 8 or len(musicas) != 5 or len(ordem) != js[:js.index('const IND_MUSICAS')].count("\n  ['"):
        sys.exit('Não consegui ler js/indice.js inteiro: cada estudo precisa estar numa linha própria')
    for m in musicas:
        errados = [p for p in m['paradas'] if p not in ordem]
        if errados: sys.exit(f"js/indice.js: o caminho de {m['t']} aponta para estudos que não existem: {errados}")
        m['paradas'].sort(key=ordem.index)
    return assuntos, musicas


def tradutor():
    tx = (RAIZ / 'js' / 'i18n-textos.js').read_text(encoding='utf-8')
    dic = {gl.js_str(m.group(1)): (gl.js_str(m.group(2)), gl.js_str(m.group(3)))
           for m in re.finditer('^' + gl.STR + r':\s*\[' + gl.STR + r',\s*' + gl.STR + r'\]', tx, re.M)}
    def tr(s, cod):
        if cod == 'pt' or s in IGUAIS: return s
        if s not in dic: sys.exit(f'Sem tradução em js/i18n-textos.js: {s}')
        return dic[s][0 if cod == 'es' else 1]
    return tr


def gerar_todas():
    assuntos, musicas = carregar(); tr, e = tradutor(), html.escape
    licoes, topicos = gl.carregar(), {t['id']: t for t in gt.carregar()[1]}
    todos = {x['id']: x for a in assuntos for x in a['itens']}
    n = sum(x['tipo'] != 'ref' for x in todos.values())
    paginas = {}

    def destino(x, cod):  # endereço a partir de <idioma>/indice/
        if x['tipo'] == 'licao': return f"../licoes/{gl.slug(licoes[cod][int(x['alvo']) - 1]['titulo'])}/"
        if x['tipo'] == 'teoria': return f"../teoria/{topicos[x['alvo']]['slugs'][cod]}/"
        if x['tipo'] == 'ref': return '../' + x['alvo']
        return f"../#ir-{x['id']}"

    def link(x, cod): return f'<a href="{destino(x, cod)}" data-local>{e(tr(x["t"], cod))}</a>'

    for cod in LANGS:
        T, C = TEXTOS[cod], gl.TEXTOS[cod]
        blocos = ''
        for a in assuntos:
            itens = ''.join(f'      <li>{link(x, cod)}<span class="muted">{e(tr(x["grupo"], cod))} · {e(tr(x["onde"], cod))}</span></li>\n' for x in a['itens'])
            blocos += f'    <h2 id="{a["id"]}">{e(tr(a["t"], cod))}</h2>\n    <p>{e(tr(a["d"], cod))}</p>\n    <ul class="licoes-indice">\n{itens}    </ul>\n'
        rotas = ''.join(f'    <h3>{e(tr(m["t"], cod))}</h3>\n    <ol>{"".join("<li>" + link(todos[p], cod) + "</li>" for p in m["paradas"])}</ol>\n' for m in musicas)
        corpo = f'''  <div class="card">
    <p class="muted licao-kicker"><a href="../" data-local>{e(C['inicio'])}</a> › {e(T['titulo'])}</p>
    <h1>{e(T['titulo'])}</h1>
    <p>{e(T['intro'].format(n=n, a=len(assuntos)))}</p>
    <div class="row"><a class="btn" href="../#indice" data-local>{e(T['abrir'])}</a></div>
{blocos}    <h2>{e(T['caminhos'])}</h2>
    <p>{e(T['caminhos_d'])}</p>
{rotas}  </div>'''
        desc = T['desc'].format(n=n)
        partes = [{'@type': 'ItemList', 'name': tr(a['t'], cod), 'itemListElement': [
            {'@type': 'ListItem', 'position': k + 1, 'name': tr(x['t'], cod), 'url': gl.url(cod) + destino(x, cod)[3:]} for k, x in enumerate(a['itens'])]} for a in assuntos]
        dados = {'@context': 'https://schema.org', '@graph': [
            {'@type': 'CollectionPage', 'name': T['titulo'], 'url': gl.url(cod, PASTA), 'inLanguage': LANGS[cod], 'description': desc, 'isAccessibleForFree': True, 'hasPart': partes},
            gl.migalhas(cod, [(C['inicio'], gl.url(cod)), (T['titulo'], gl.url(cod, PASTA))])]}
        gl.CABECALHO = CABECALHO
        paginas[('' if cod == 'pt' else cod + '/') + f'{PASTA}/index.html'] = gl.pagina(
            cod, 1, gl.titulo_pagina(T['seo'], T['titulo']), desc, {c: gl.url(c, PASTA) for c in LANGS}, corpo, dados, 'website')
    return paginas


def main():
    if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
    paginas = gerar_todas(); arquivos = dict(paginas)
    arquivos['sitemap.xml'] = gl.sitemap_com_bloco('indice', gl.sitemap_bloco('indice', [{c: gl.url(c, PASTA) for c in LANGS}], paginas))
    if '--verificar' in sys.argv:
        velhas = [c for c, txt in arquivos.items() if not (RAIZ / c).exists() or (RAIZ / c).read_text(encoding='utf-8') != txt]
        if velhas: print('Páginas do índice desatualizadas: ' + ', '.join(velhas) + '. Rode: python ferramentas/gerar_indice.py'); sys.exit(1)
        return
    for caminho, txt in arquivos.items():
        (RAIZ / caminho).parent.mkdir(parents=True, exist_ok=True); (RAIZ / caminho).write_bytes(txt.encode('utf-8'))
    gl.salvar_datas()
    print(f'{len(paginas)} páginas do índice geradas e sitemap.xml atualizado')


if __name__ == '__main__':
    main()
