"""
Gera os diagramas UML do projeto em PNG (docs/*.png).

Uso:  python docs/gerar_diagramas.py
Requer: matplotlib  (pip install matplotlib)
"""
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Ellipse, FancyBboxPatch, Polygon, Rectangle

PASTA = Path(__file__).resolve().parent
DPI_TELA = 100
DPI_SAIDA = 200

TINTA = "#1f2937"
LINHA = "#374151"
FUNDO_CLASSE = "#fffbea"
CAB_CLASSE = "#fde68a"
FUNDO_SERV = "#e0f2fe"
CAB_SERV = "#7dd3fc"
FUNDO_UC = "#e8f0fe"
BORDA_UC = "#3b5bdb"

FS = 9.5                       # fonte padrão (pt)
PX = DPI_TELA / 72             # px por pt
CW = 0.60 * FS * PX            # largura média de caractere (px)
LH = FS * PX * 1.45            # altura de linha (px)
PAD = 8


def nova_figura(w, h):
    fig = plt.figure(figsize=(w / DPI_TELA, h / DPI_TELA), dpi=DPI_TELA)
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_xlim(0, w)
    ax.set_ylim(h, 0)  # y cresce para baixo, como em tela
    ax.axis("off")
    fig.patch.set_facecolor("white")
    return fig, ax


def salvar(fig, nome):
    caminho = PASTA / nome
    fig.savefig(caminho, dpi=DPI_SAIDA, facecolor="white")
    plt.close(fig)
    print("gerado:", caminho)


# --------------------------------------------------------------------- setas
def _cabeca(ax, p_ant, p_fim, tipo):
    """Desenha a ponta em p_fim, vindo de p_ant."""
    import math

    dx, dy = p_fim[0] - p_ant[0], p_fim[1] - p_ant[1]
    n = math.hypot(dx, dy) or 1
    ux, uy = dx / n, dy / n
    px, py = -uy, ux
    x, y = p_fim
    if tipo == "heranca":
        L, W = 16, 9
        pts = [(x, y), (x - ux * L + px * W, y - uy * L + py * W), (x - ux * L - px * W, y - uy * L - py * W)]
        ax.add_patch(Polygon(pts, closed=True, fc="white", ec=LINHA, lw=1.2, zorder=5))
    elif tipo in ("composicao", "agregacao"):
        L, W = 22, 7
        pts = [(x, y), (x - ux * L / 2 + px * W, y - uy * L / 2 + py * W),
               (x - ux * L, y - uy * L), (x - ux * L / 2 - px * W, y - uy * L / 2 - py * W)]
        fc = LINHA if tipo == "composicao" else "white"
        ax.add_patch(Polygon(pts, closed=True, fc=fc, ec=LINHA, lw=1.2, zorder=5))
    elif tipo == "aberta":
        L, W = 12, 6
        ax.plot([x - ux * L + px * W, x, x - ux * L - px * W], [y - uy * L + py * W, y, y - uy * L - py * W],
                color=LINHA, lw=1.2, zorder=5)


def ligar(ax, pontos, fim=None, inicio=None, tracejado=False, rotulo=None, rot_pos=None,
          mult_ini=None, mult_fim=None, cor=LINHA):
    xs, ys = zip(*pontos)
    ax.plot(xs, ys, color=cor, lw=1.2, ls=(0, (5, 4)) if tracejado else "-", zorder=2)
    if fim:
        _cabeca(ax, pontos[-2], pontos[-1], fim)
    if inicio:
        _cabeca(ax, pontos[1], pontos[0], inicio)
    if rotulo:
        rx, ry = rot_pos or ((pontos[0][0] + pontos[-1][0]) / 2, (pontos[0][1] + pontos[-1][1]) / 2)
        ax.text(rx, ry, rotulo, fontsize=FS - 0.5, color=TINTA, ha="center", va="center", style="italic",
                bbox=dict(fc="white", ec="none", pad=1.5), zorder=6)
    for mult, (a, b) in ((mult_ini, (pontos[0], pontos[1])), (mult_fim, (pontos[-1], pontos[-2]))):
        if mult:
            texto, dx, dy = mult
            ax.text(a[0] + dx, a[1] + dy, texto, fontsize=FS - 0.5, color=TINTA, ha="center", va="center", zorder=6)


# --------------------------------------------------------------------- classes
class Caixa:
    def __init__(self, x, y, w, h):
        self.x, self.y, self.w, self.h = x, y, w, h

    @property
    def cx(self):
        return self.x + self.w / 2

    @property
    def cy(self):
        return self.y + self.h / 2

    def topo(self, dx=0):
        return (self.cx + dx, self.y)

    def base(self, dx=0):
        return (self.cx + dx, self.y + self.h)

    def esq(self, dy=0):
        return (self.x, self.cy + dy)

    def dir(self, dy=0):
        return (self.x + self.w, self.cy + dy)


def medir_classe(nome, atributos, metodos, estereotipo=None):
    linhas = [nome] + atributos + metodos + ([f"«{estereotipo}»"] if estereotipo else [])
    w = max(len(s) for s in linhas) * CW + 2 * PAD + 6
    cab = LH * (2 if estereotipo else 1) + PAD
    h = cab + max(len(atributos), 1) * LH + PAD + max(len(metodos), 1) * LH + PAD
    return w, h


def classe(ax, x, y, nome, atributos, metodos, estereotipo=None, abstrata=False, servico=False, largura=None):
    w, h = medir_classe(nome, atributos, metodos, estereotipo)
    w = largura or w
    fundo, cab_cor = (FUNDO_SERV, CAB_SERV) if servico else (FUNDO_CLASSE, CAB_CLASSE)
    cab = LH * (2 if estereotipo else 1) + PAD
    ax.add_patch(Rectangle((x, y), w, h, fc=fundo, ec=LINHA, lw=1.3, zorder=3))
    ax.add_patch(Rectangle((x, y), w, cab, fc=cab_cor, ec=LINHA, lw=1.3, zorder=3))
    ty = y + PAD / 2 + LH / 2
    if estereotipo:
        ax.text(x + w / 2, ty, f"«{estereotipo}»", ha="center", va="center", fontsize=FS - 0.5, color=TINTA, zorder=4)
        ty += LH
    ax.text(x + w / 2, ty, nome, ha="center", va="center", fontsize=FS + 1, weight="bold",
            style="italic" if abstrata else "normal", color=TINTA, zorder=4)
    yy = y + cab + PAD / 2
    for a in atributos:
        ax.text(x + PAD, yy + LH / 2, a, va="center", fontsize=FS, color=TINTA, family="monospace", zorder=4)
        yy += LH
    yy = y + cab + max(len(atributos), 1) * LH + PAD
    ax.plot([x, x + w], [yy, yy], color=LINHA, lw=1.1, zorder=4)
    yy += PAD / 2
    for m in metodos:
        ax.text(x + PAD, yy + LH / 2, m, va="center", fontsize=FS, color=TINTA, family="monospace", zorder=4)
        yy += LH
    return Caixa(x, y, w, h)


def diagrama_classes():
    fig, ax = nova_figura(1780, 1240)
    ax.text(20, 26, "Diagrama de Classes - Sistema de Matrículas", fontsize=15, weight="bold", color=TINTA, va="center")

    usuario = classe(ax, 690, 60, "Usuario",
                     ["- id: string", "- nome: string", "- email: string", "- tipo: string", "- cursoId: number"],
                     ["+ getPaginaInicial(): string", "+ getPrimeiroNome(): string"], abstrata=True)

    aluno = classe(ax, 70, 330, "Aluno", [],
                   ["+ listarMatriculas(periodo): Matricula[]",
                    "+ matricular(disciplina, tipo, periodo, atuais): Matricula",
                    "+ cancelarMatricula(matricula, periodo): void",
                    "+ consultarCobranca(periodo): Cobranca"])

    professor = classe(ax, 640, 330, "Professor", [],
                       ["+ listarDisciplinas(): Disciplina[]",
                        "+ listarAlunosMatriculados(disciplina): Matricula[]"])

    secretaria = classe(ax, 1180, 330, "Secretaria", [],
                        ["+ cadastrarCurso(curso): Curso", "+ removerCurso(id): void",
                         "+ abrirPeriodo(periodo): PeriodoMatricula", "+ removerPeriodo(id): void",
                         "+ encerrarPeriodo(periodo): Resultado[]",
                         "+ cadastrarDisciplina(disciplina): Disciplina",
                         "+ atribuirProfessor(disciplina, professorId): void",
                         "+ removerDisciplina(id): void", "+ listarUsuarios(): Usuario[]",
                         "+ alterarUsuario(id, dados): void", "+ listarCobrancas(periodo): Cobranca[]",
                         "+ registrarPagamento(cobranca): void"])

    matricula = classe(ax, 70, 700, "Matricula",
                       ["+ LIMITE_OBRIGATORIAS: number = 4 {static}",
                        "+ LIMITE_OPTATIVAS: number = 2 {static}",
                        "- id: number", "- tipo: 'obrigatoria' | 'optativa'", "- criadoEm: Date"],
                       ["+ limitePorTipo(tipo): number {static}",
                        "+ verificarLimites(tipo, atuais): void {static}",
                        "+ getTipoFormatado(): string"])

    disciplina = classe(ax, 640, 640, "Disciplina",
                        ["+ MAX_ALUNOS: number = 60 {static}", "+ MIN_ALUNOS: number = 3 {static}",
                         "- id: number", "- codigo: string", "- nome: string", "- creditos: number",
                         "- valor: number", "- totalInscritos: number",
                         "- status: 'aberta' | 'ativa' | 'cancelada'"],
                        ["+ vagasRestantes(): number", "+ temVaga(): boolean", "+ estaAberta(): boolean",
                         "+ avaliarAtivacao(): string", "+ validar(): void"])

    curso = classe(ax, 1180, 700, "Curso",
                   ["- id: number", "- nome: string", "- creditos: number", "- disciplinas: Disciplina[]"],
                   ["+ adicionarDisciplina(d): void", "+ validar(): void"])

    periodo = classe(ax, 1180, 950, "PeriodoMatricula",
                     ["- id: number", "- semestre: string", "- dataInicio: Date", "- dataFim: Date",
                      "- encerrado: boolean"],
                     ["+ estaAberto(): boolean", "+ getSituacao(): string", "+ validar(): void"])

    cobranca = classe(ax, 70, 1030, "Cobranca",
                      ["- id: number", "- valorTotal: number", "- status: 'pendente' | 'paga'"],
                      ["+ getValorFormatado(): string"])

    sistema = classe(ax, 430, 1030, "SistemaCobrancas", [],
                     ["+ obterDoAluno(alunoId, periodoId): Cobranca",
                      "+ listarPorPeriodo(periodoId): Cobranca[]",
                      "+ marcarComoPaga(id): void"], estereotipo="service", servico=True)

    # herança (barramento comum)
    yb = 300
    ligar(ax, [aluno.topo(), (aluno.cx, yb)])
    ligar(ax, [professor.topo(), (professor.cx, yb)])
    ligar(ax, [secretaria.topo(), (secretaria.cx, yb)])
    ligar(ax, [(aluno.cx, yb), (secretaria.cx, yb)])
    ligar(ax, [(usuario.cx, yb), usuario.base()], fim="heranca")

    # Aluno 1 -- 0..6 Matricula
    ligar(ax, [aluno.base(-60), (aluno.cx - 60, matricula.y)], rotulo="realiza",
          rot_pos=(aluno.cx - 60, (aluno.y + aluno.h + matricula.y) / 2),
          mult_ini=("1", 14, 12), mult_fim=("0..6", 22, -12))

    # Matricula * -- 1 Disciplina
    ym = matricula.y + 70
    ligar(ax, [(matricula.x + matricula.w, ym), (disciplina.x, ym)], rotulo="refere-se a",
          mult_ini=("0..60", 24, -12), mult_fim=("1", -12, -12))

    # Professor 1 -- 0..* Disciplina
    ligar(ax, [professor.base(), (professor.cx, disciplina.y)], rotulo="leciona",
          rot_pos=(professor.cx, (professor.y + professor.h + disciplina.y) / 2),
          mult_ini=("0..1", 22, 12), mult_fim=("0..*", 22, -12))

    # Curso 1 <>-- * Disciplina (composição)
    yc = curso.y + 60
    ligar(ax, [(disciplina.x + disciplina.w, yc), (curso.x, yc)], fim="composicao", rotulo="constituído por",
          mult_ini=("1..*", 22, -12), mult_fim=("1", -30, -12))

    # PeriodoMatricula 1 -- * Disciplina (currículo do semestre)
    yp = periodo.y + 50
    ligar(ax, [(periodo.x, yp), (disciplina.x + disciplina.w - 60, yp),
               (disciplina.x + disciplina.w - 60, disciplina.y + disciplina.h)],
          rotulo="currículo do semestre", rot_pos=((periodo.x + disciplina.x + disciplina.w) / 2 + 20, yp),
          mult_ini=("1", -12, -12), mult_fim=("0..*", 22, 14))

    # Aluno 1 -- * Cobranca (contorna Matricula pela esquerda)
    ya = aluno.y + aluno.h - 20
    ligar(ax, [(aluno.x, ya), (42, ya), (42, cobranca.y + 30), (cobranca.x, cobranca.y + 30)],
          mult_ini=("1", -10, -12), mult_fim=("0..*", -14, -12),
          rotulo="é cobrado", rot_pos=(42, (ya + cobranca.y) / 2 + 120))

    # PeriodoMatricula 1 -- * Cobranca
    yq = periodo.y + periodo.h - 20
    ligar(ax, [(periodo.x, yq), (periodo.x - 40, yq), (periodo.x - 40, 1215), (cobranca.cx, 1215),
               (cobranca.cx, cobranca.y + cobranca.h)],
          mult_ini=("1", -12, -12), mult_fim=("0..*", 20, 12), rotulo="referente a", rot_pos=(720, 1215))

    # SistemaCobrancas ..> Cobranca (gera)
    ys = sistema.y + 50
    ligar(ax, [(sistema.x, ys), (cobranca.x + cobranca.w, ys)], tracejado=True, fim="aberta", rotulo="«gera»")

    # Matricula ..> SistemaCobrancas (notifica)
    xn = matricula.x + matricula.w - 40
    yn = (matricula.y + matricula.h + sistema.y) / 2
    ligar(ax, [(xn, matricula.y + matricula.h), (xn, yn), (sistema.cx, yn), (sistema.cx, sistema.y)],
          tracejado=True, fim="aberta", rotulo="«notifica»", rot_pos=((xn + sistema.cx) / 2, yn))

    salvar(fig, "diagrama-classes.png")


# --------------------------------------------------------------------- casos de uso
def ator(ax, x, y, nome):
    ax.add_patch(plt.Circle((x, y), 11, fc="white", ec=LINHA, lw=1.5, zorder=3))
    ax.plot([x, x], [y + 11, y + 45], color=LINHA, lw=1.5)
    ax.plot([x - 20, x + 20], [y + 23, y + 23], color=LINHA, lw=1.5)
    ax.plot([x, x - 16], [y + 45, y + 70], color=LINHA, lw=1.5)
    ax.plot([x, x + 16], [y + 45, y + 70], color=LINHA, lw=1.5)
    ax.text(x, y + 86, nome, ha="center", va="center", fontsize=FS + 1, weight="bold", color=TINTA)
    return (x, y + 35)


def caso(ax, x, y, texto, w=250, h=50):
    ax.add_patch(Ellipse((x, y), w, h, fc=FUNDO_UC, ec=BORDA_UC, lw=1.4, zorder=3))
    ax.text(x, y, texto, ha="center", va="center", fontsize=FS, color=TINTA, zorder=4, wrap=True)
    return {"c": (x, y), "w": w, "h": h}


def borda(uc, alvo):
    """Ponto na borda da elipse na direção de alvo."""
    import math

    (cx, cy), a, b = uc["c"], uc["w"] / 2, uc["h"] / 2
    dx, dy = alvo[0] - cx, alvo[1] - cy
    t = 1 / math.sqrt((dx / a) ** 2 + (dy / b) ** 2)
    return (cx + dx * t, cy + dy * t)


def assoc(ax, ponto_ator, uc):
    ax.plot([ponto_ator[0], borda(uc, ponto_ator)[0]], [ponto_ator[1], borda(uc, ponto_ator)[1]],
            color=LINHA, lw=1.1, zorder=2)


def include(ax, de, para, rotulo="«include»"):
    p1, p2 = borda(de, para["c"]), borda(para, de["c"])
    ligar(ax, [p1, p2], tracejado=True, fim="aberta", rotulo=rotulo)


def diagrama_casos_de_uso():
    fig, ax = nova_figura(1400, 1040)
    ax.text(20, 22, "Diagrama de Casos de Uso - Sistema de Matrículas", fontsize=15, weight="bold",
            color=TINTA, va="center")
    ax.add_patch(FancyBboxPatch((250, 70), 900, 950, boxstyle="round,pad=0,rounding_size=12",
                                fc="#fafafa", ec=LINHA, lw=1.4))
    ax.text(700, 92, "Sistema de Matrículas", ha="center", fontsize=FS + 2, weight="bold", color=TINTA)

    a_usuario = ator(ax, 110, 95, "Usuário")
    a_aluno = ator(ax, 110, 330, "Aluno")
    a_prof = ator(ax, 110, 720, "Professor")
    a_sec = ator(ax, 1290, 470, "Secretaria")
    a_cob = ator(ax, 1290, 860, "Sistema de\nCobranças")

    # generalização: Aluno, Professor e Secretaria são Usuários
    ligar(ax, [(110, 319), (110, 196)], fim="heranca")
    ligar(ax, [(96, 720), (40, 720), (40, 128), (86, 128)], fim="heranca")
    ligar(ax, [(1290, 459), (1290, 50), (110, 50), (110, 84)], fim="heranca")

    login = caso(ax, 440, 150, "Fazer login\n(Supabase Auth)", w=220, h=56)
    matr = caso(ax, 420, 270, "Matricular-se em disciplina\n(4 obrigatórias + 2 optativas)", w=300, h=62)
    cancel = caso(ax, 420, 370, "Cancelar matrícula", w=260)
    consc = caso(ax, 420, 460, "Consultar cobrança", w=260)
    alunos_disc = caso(ax, 420, 720, "Consultar alunos matriculados\nna disciplina", w=300, h=62)
    validar = caso(ax, 770, 190, "Verificar período, vagas (60)\ne limites de disciplinas", w=270, h=62)

    cursos = caso(ax, 920, 300, "Manter cursos")
    disc = caso(ax, 920, 385, "Gerar currículo do semestre\n(manter disciplinas)", w=260, h=62)
    periodo = caso(ax, 920, 470, "Abrir período de matrículas")
    usuarios = caso(ax, 920, 555, "Manter alunos e professores")
    pagamento = caso(ax, 920, 640, "Registrar pagamento")
    encerrar = caso(ax, 920, 740, "Encerrar período\n(ativa ≥ 3 / cancela)", w=250, h=62)
    notif = caso(ax, 650, 900, "Notificar sistema de cobranças", w=290)

    assoc(ax, a_usuario, login)
    for uc in (matr, cancel, consc):
        assoc(ax, a_aluno, uc)
    assoc(ax, a_prof, alunos_disc)
    for uc in (cursos, disc, periodo, usuarios, pagamento, encerrar):
        assoc(ax, a_sec, uc)
    assoc(ax, a_cob, notif)

    include(ax, matr, validar)
    ligar(ax, [(570, 270), (640, 270), (640, 870)], tracejado=True, fim="aberta",
          rotulo="«include»", rot_pos=(640, 600))
    ligar(ax, [(550, 370), (605, 370), (605, 872)], tracejado=True, fim="aberta",
          rotulo="«include»", rot_pos=(605, 680))
    include(ax, encerrar, notif)

    salvar(fig, "diagrama-casos-de-uso.png")


# --------------------------------------------------------------------- arquitetura
def bloco(ax, x, y, w, h, titulo, itens, fc, ec):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0,rounding_size=10", fc=fc, ec=ec, lw=1.5, zorder=2))
    ax.text(x + 14, y + 22, titulo, fontsize=FS + 2, weight="bold", color=TINTA, va="center")
    yy = y + 48
    for it in itens:
        ax.text(x + 18, yy, it, fontsize=FS, color=TINTA, family="monospace", va="center")
        yy += LH + 1
    return Caixa(x, y, w, h)


def diagrama_arquitetura():
    fig, ax = nova_figura(1300, 700)
    ax.text(20, 26, "Arquitetura - Sistema de Matrículas", fontsize=15, weight="bold", color=TINTA, va="center")
    ax.add_patch(FancyBboxPatch((20, 55), 820, 620, boxstyle="round,pad=0,rounding_size=12",
                                fc="#f8fafc", ec="#94a3b8", lw=1.2, ls="--"))
    ax.text(36, 74, "Navegador (front-end estático: HTML5 + CSS3 + JavaScript ES Modules)",
            fontsize=FS, color="#475569", va="center")

    vis = bloco(ax, 45, 95, 770, 100, "Visão - páginas HTML + Bootstrap 5",
                ["index.html (login/cadastro)   aluno.html   professor.html   secretaria.html",
                 "css/style.css  ·  Bootstrap 5.3 (CDN)  ·  Bootstrap Icons"], "#ede9fe", "#7c3aed")
    ctl = bloco(ax, 45, 230, 770, 100, "Controladores de página - js/pages/",
                ["aluno.js   professor.js   secretaria.js",
                 "ui.js (toasts, navbar, formatação, escape de HTML)"], "#e0e7ff", "#4f46e5")
    mdl = bloco(ax, 45, 365, 770, 120, "Modelo de domínio - js/models/  (= diagrama de classes)",
                ["Usuario <- Aluno, Professor, Secretaria",
                 "Curso   Disciplina   PeriodoMatricula   Matricula   Cobranca",
                 "regras: 4 obrigatórias + 2 optativas, máx. 60, mín. 3"], "#fef9c3", "#ca8a04")
    srv = bloco(ax, 45, 520, 770, 130, "Serviços de acesso a dados - js/services/",
                ["AuthService   UsuarioService   CursoService   PeriodoService",
                 "DisciplinaService   MatriculaService   SistemaCobrancas",
                 "supabaseClient.js  ->  supabase-js v2 (createClient)"], "#e0f2fe", "#0284c7")

    sup = bloco(ax, 900, 55, 380, 620, "Supabase (nuvem)", [], "#dcfce7", "#16a34a")
    bloco(ax, 925, 100, 330, 110, "Supabase Auth",
          ["login e-mail/senha", "sessão JWT", "auth.users"], "#f0fdf4", "#16a34a")
    bloco(ax, 925, 230, 330, 190, "PostgreSQL",
          ["cursos   perfis", "periodos_matricula", "disciplinas   matriculas", "cobrancas",
           "+ RLS por tipo de usuário"], "#f0fdf4", "#16a34a")
    bloco(ax, 925, 440, 330, 215, "Regras no banco (triggers)",
          ["validar_matricula()", "validar_cancelamento()", "apos_matricula()",
           "  -> recalcular_cobranca()", "encerrar_periodo() [RPC]", "handle_new_user()"], "#f0fdf4", "#16a34a")

    for a, b in ((vis, ctl), (ctl, mdl), (mdl, srv)):
        ligar(ax, [a.base(), b.topo()], fim="aberta")
    ligar(ax, [srv.dir(), (sup.x, srv.cy)], fim="aberta", inicio="aberta", rotulo="HTTPS",
          rot_pos=(858, srv.cy - 16))
    ligar(ax, [srv.dir(-40), (860, srv.cy - 40), (860, 155), (925, 155)], tracejado=True, fim="aberta",
          rotulo="sessão", rot_pos=(860, 300))

    salvar(fig, "diagrama-arquitetura.png")


if __name__ == "__main__":
    diagrama_casos_de_uso()
    diagrama_classes()
    diagrama_arquitetura()
