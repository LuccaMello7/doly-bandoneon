"""Roda os testes automáticos do BanDoly num navegador invisível.

Uso:  python tests/rodar_testes.py            (todos)
      python tests/rodar_testes.py funil      (só os que têm "funil" no nome)

Monta tests/_execucao.html (o index.html + tests/testes.js), abre no Edge ou
Chrome em modo headless e mostra o resultado. Sai com código 1 se algo falhar.
Para usar outro navegador, defina a variável de ambiente NAVEGADOR com o caminho.
"""
import html, json, os, re, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

os.environ.setdefault('PYTHONIOENCODING', 'utf-8')  # os geradores escrevem acentos; no Windows o padrão é outro
RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / 'ferramentas'))
from gerar_idiomas import com_scripts_idioma
FATIAS = 3  # partes que rodam ao mesmo tempo, cada uma num navegador com perfil próprio
CANDIDATOS = [
    os.environ.get('NAVEGADOR', ''),
    r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files\Google\Chrome\Application\chrome.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
]


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    nav = next((c for c in CANDIDATOS if c and Path(c).exists()), None)
    if not nav:
        sys.exit('Nenhum navegador encontrado. Defina NAVEGADOR com o caminho do Edge ou Chrome.')
    pagina = (RAIZ / 'index.html').read_text(encoding='utf-8')
    sw = (RAIZ / 'sw.js').read_text(encoding='utf-8')
    # o que vem depois do # aponta para um trecho da mesma página (doly-costa/#videos é o arquivo doly-costa/)
    faltando = sorted({a.split('#')[0] for a in re.findall(r'(?:src|href)="((?!https?:|#|data:)[^"]+)"', pagina)} - {''})
    faltando = [a for a in faltando if f'"{a}"' not in sw]
    for a in faltando:
        print(f'FALHA  sw.js não guarda "{a}" para uso offline (adicione em ARQUIVOS)')
    # as páginas em espanhol e inglês precisam ser geradas de novo quando o index.html ou o dicionário mudam
    # o mesmo para as páginas das lições, geradas a partir de js/licoes.js e js/licoes-traducao.js
    ferramenta = lambda nome, *args: subprocess.run([sys.executable, str(RAIZ / 'ferramentas' / nome), *args],
                                                    capture_output=True, text=True, encoding='utf-8')
    geradores = ('gerar_idiomas.py', 'gerar_licoes.py', 'gerar_teoria.py', 'gerar_indice.py', 'gerar_referencia.py')
    with ThreadPoolExecutor(6) as grupo:  # as conferências não dependem umas das outras: rodam ao mesmo tempo
        feitos = list(grupo.map(lambda g: ferramenta(g, '--verificar'), geradores))
        grade = grupo.submit(ferramenta, 'grade8.py', '--verificar').result()
        pecas = grupo.submit(ferramenta, 'pecas.py', '--verificar').result()
        mapa = grupo.submit(ferramenta, 'verificar_arquitetura.py').result()
        sobra = grupo.submit(ferramenta, 'limpar_css.py', '--verificar').result()
    for gerador, r in zip(geradores, feitos):
        if r.returncode:
            print('FALHA  ' + (r.stdout.strip() or r.stderr.strip()))
            faltando.append(gerador)
    # grid de 8 pontos: todo espaçamento novo precisa cair no grid (ferramentas/grade8.py)
    r = grade
    if r.returncode:
        print('FALHA  espaçamentos fora do grid de 8 pontos:\n       ' + r.stdout.strip().replace('\n', '\n       '))
        faltando.append('grade8.py')
    # peças comuns: letras e cantos só nos tamanhos combinados (ferramentas/pecas.py)
    if pecas.returncode:
        print('FALHA  letras ou cantos fora das peças comuns:\n       ' + pecas.stdout.strip().replace('\n', '\n       '))
        faltando.append('pecas.py')
    # o mapa da arquitetura precisa bater com o código (ordem dos scripts e áreas)
    r = mapa
    if r.returncode:
        print('FALHA  ' + r.stdout.strip())
        faltando.append('verificar_arquitetura.py')
    # CSS que nunca vale: classe que não existe mais ou regra sempre trocada por outra mais abaixo
    if sobra.returncode:
        print('FALHA  ' + sobra.stdout.strip().replace('\n', '\n       '))
        faltando.append('limpar_css.py')
    pagina = com_scripts_idioma(pagina)  # os testes trocam de idioma na própria página: precisam do dicionário
    captura = ('<base href="../">\n<script>window.__erros=[];'
               'window.onerror=(m,s,l)=>{window.__erros.push(m+" ("+(s||"").split("/").pop()+":"+l+")");};'
               'document.addEventListener("securitypolicyviolation",e=>window.__erros.push("CSP bloqueou "+e.violatedDirective+": "+e.blockedURI));</script>')
    pagina = pagina.replace('<head>', '<head>\n' + captura, 1)
    # sem a contagem de visitas (GoatCounter): ela busca um script na internet, e uma rede lenta deixava o
    # navegador esperando até o tempo acabar; além disso, os testes não devem contar como visitas
    pagina = re.sub(r'<script data-goatcounter[^>]*></script>', '', pagina)
    pagina = pagina.replace('</body>', '<script src="tests/testes.js" type="text/depois"></script>\n</body>', 1)  # js/partida.js põe depois dos scripts do app
    so = ' '.join(sys.argv[1:])

    def fatia(i):
        saida = RAIZ / 'tests' / f'_execucao{i}.html'
        saida.write_text(pagina.replace('<script>window.__erros=[];', f'<script>window.__erros=[];window.__fatia=[{i},{FATIAS}];window.__so={json.dumps(so)};', 1), encoding='utf-8')
        preso = None
        # o navegador invisível às vezes trava ao abrir: tenta de novo. Travou duas vezes no mesmo teste, o problema é do teste
        for espera in (30, 45, 90):  # o normal são uns 5 s por parte
            perfil = tempfile.mkdtemp(prefix='bandoly-testes-')  # perfil novo: um que ficou preso não atrapalha
            try:
                r = subprocess.run([nav, f'--user-data-dir={perfil}', '--headless', '--disable-gpu', '--allow-file-access-from-files', '--enable-logging=stderr',
                                    '--autoplay-policy=no-user-gesture-required', '--virtual-time-budget=30000', '--dump-dom', saida.as_uri()],
                                   capture_output=True, timeout=espera)
                dom, log = r.stdout, r.stderr
            except subprocess.TimeoutExpired as e:
                dom, log = e.stdout or b'', e.stderr or b''
            finally:
                shutil.rmtree(perfil, ignore_errors=True)
            m = re.search(r'<pre id="resultado-testes">(.*?)</pre>', (dom or b'').decode('utf-8', 'replace'), re.S)
            if m:
                return html.unescape(m.group(1))
            vistos = re.findall(r'"TESTE (.*?)", source', (log or b'').decode('utf-8', 'replace'))
            agora = vistos[-1] if vistos else 'a página não abriu'
            print(f'(parte {i + 1}: o navegador não terminou; último teste: {agora})', flush=True)
            if vistos and agora == preso:
                break
            preso = agora
        return f'FALHA  a parte {i + 1} travou em: {agora}\nFATIA 0/1'

    with ThreadPoolExecutor(FATIAS) as grupo:
        partes = list(grupo.map(fatia, range(FATIAS)))
    texto = '\n'.join(partes)
    contas = [tuple(map(int, x)) for x in re.findall(r'^FATIA (\d+)/(\d+)$', texto, re.M)]
    print(re.sub(r'^FATIA .*\n?', '', texto, flags=re.M).strip())
    print(f'\n{sum(a for a, _ in contas)}/{sum(b for _, b in contas)} testes passaram.')
    sys.exit(1 if 'FALHA' in texto or faltando else 0)


if __name__ == '__main__':
    main()
