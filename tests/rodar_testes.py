"""Roda os testes automáticos do BanDoly num navegador invisível.

Uso:  python tests/rodar_testes.py

Monta tests/_execucao.html (o index.html + tests/testes.js), abre no Edge ou
Chrome em modo headless e mostra o resultado. Sai com código 1 se algo falhar.
Para usar outro navegador, defina a variável de ambiente NAVEGADOR com o caminho.
"""
import html, os, re, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

os.environ.setdefault('PYTHONIOENCODING', 'utf-8')  # os geradores escrevem acentos; no Windows o padrão é outro
RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / 'ferramentas'))
from gerar_idiomas import com_scripts_idioma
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
    geradores = ('gerar_idiomas.py', 'gerar_licoes.py', 'gerar_teoria.py', 'gerar_referencia.py')
    with ThreadPoolExecutor(6) as grupo:  # as conferências não dependem umas das outras: rodam ao mesmo tempo
        feitos = list(grupo.map(lambda g: ferramenta(g, '--verificar'), geradores))
        grade = grupo.submit(ferramenta, 'grade8.py', '--verificar').result()
        mapa = grupo.submit(ferramenta, 'verificar_arquitetura.py').result()
    for gerador, r in zip(geradores, feitos):
        if r.returncode:
            print('FALHA  ' + (r.stdout.strip() or r.stderr.strip()))
            faltando.append(gerador)
    # grid de 8 pontos: todo espaçamento novo precisa cair no grid (ferramentas/grade8.py)
    r = grade
    if r.returncode:
        print('FALHA  espaçamentos fora do grid de 8 pontos:\n       ' + r.stdout.strip().replace('\n', '\n       '))
        faltando.append('grade8.py')
    # o mapa da arquitetura precisa bater com o código (ordem dos scripts e áreas)
    r = mapa
    if r.returncode:
        print('FALHA  ' + r.stdout.strip())
        faltando.append('verificar_arquitetura.py')
    pagina = com_scripts_idioma(pagina)  # os testes trocam de idioma na própria página: precisam do dicionário
    captura = ('<base href="../">\n<script>window.__erros=[];'
               'window.onerror=(m,s,l)=>{window.__erros.push(m+" ("+(s||"").split("/").pop()+":"+l+")");};'
               'document.addEventListener("securitypolicyviolation",e=>window.__erros.push("CSP bloqueou "+e.violatedDirective+": "+e.blockedURI));</script>')
    pagina = pagina.replace('<head>', '<head>\n' + captura, 1)
    # sem a contagem de visitas (GoatCounter): ela busca um script na internet, e uma rede lenta deixava o
    # navegador esperando até o tempo acabar; além disso, os testes não devem contar como visitas
    pagina = re.sub(r'<script data-goatcounter[^>]*></script>', '', pagina)
    pagina = pagina.replace('</body>', '<script src="tests/testes.js" defer></script>\n</body>', 1)  # defer: roda depois dos scripts do app
    saida = RAIZ / 'tests' / '_execucao.html'
    saida.write_text(pagina, encoding='utf-8')
    cmd = [nav, '--headless', '--disable-gpu', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required',
           '--virtual-time-budget=30000', '--dump-dom', saida.as_uri()]
    # o navegador invisível às vezes trava ao abrir: tenta de novo antes de desistir
    for tentativa, espera in ((1, 25), (2, 60), (3, 120)):  # o normal são uns 6 s; travado, não adianta esperar
        perfil = tempfile.mkdtemp(prefix='bandoly-testes-')  # perfil novo: um que ficou preso não atrapalha
        try:
            dom = subprocess.run([cmd[0], f'--user-data-dir={perfil}', *cmd[1:]], capture_output=True, text=True, encoding='utf-8', timeout=espera).stdout or ''
        except subprocess.TimeoutExpired:
            dom = ''
        finally:
            shutil.rmtree(perfil, ignore_errors=True)
        if 'id="resultado-testes"' in dom:
            break
        print(f'(o navegador não terminou na tentativa {tentativa})')
    m = re.search(r'<pre id="resultado-testes">(.*?)</pre>', dom, re.S)
    if not m:
        sys.exit('Os testes não terminaram (erro ao carregar a página?).')
    texto = html.unescape(m.group(1))
    print(texto)
    sys.exit(1 if 'FALHA' in texto or faltando else 0)


if __name__ == '__main__':
    main()
