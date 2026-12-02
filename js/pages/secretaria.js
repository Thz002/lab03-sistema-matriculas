import { AuthService } from '../services/AuthService.js';
import { CursoService } from '../services/CursoService.js';
import { PeriodoService } from '../services/PeriodoService.js';
import { DisciplinaService } from '../services/DisciplinaService.js';
import { Curso } from '../models/Curso.js';
import { Disciplina } from '../models/Disciplina.js';
import { PeriodoMatricula } from '../models/PeriodoMatricula.js';
import {
  esc, moeda, dataBR, mostrarMensagem, erro, montarNavbar, comCarregando, linhaVazia, BADGE_STATUS,
} from './ui.js';

/** @type {import('../models/Secretaria.js').Secretaria} */
const secretaria = await AuthService.exigirTipo('secretaria');
montarNavbar(secretaria);

const $ = (id) => document.getElementById(id);
const estado = { periodos: [], cursos: [], usuarios: [], disciplinas: [], cobrancas: [] };
const periodoSelecionado = () => estado.periodos.find((p) => p.id === Number($('selPeriodo').value)) ?? null;

// ---------------------------------------------------------------- carga
async function carregarTudo() {
  try {
    const [periodos, cursos, usuarios] = await Promise.all([
      PeriodoService.listar(), CursoService.listar(), secretaria.listarUsuarios(),
    ]);
    Object.assign(estado, { periodos, cursos, usuarios });
    renderSelects();
    renderPeriodos();
    renderCursos();
    renderUsuarios();
    await carregarDoPeriodo();
  } catch (e) {
    erro(e);
  }
}

async function carregarDoPeriodo() {
  const periodo = periodoSelecionado();
  if (!periodo) {
    $('tabelaDisciplinas').innerHTML = linhaVazia(8, 'Crie um período de matrículas na aba Períodos.');
    $('tabelaCobrancas').innerHTML = linhaVazia(5, 'Nenhum período selecionado.');
    return;
  }
  try {
    [estado.disciplinas, estado.cobrancas] = await Promise.all([
      DisciplinaService.listarPorPeriodo(periodo.id),
      secretaria.listarCobrancas(periodo),
    ]);
    renderDisciplinas();
    renderCobrancas();
  } catch (e) {
    erro(e);
  }
}

// ---------------------------------------------------------------- render
function renderSelects() {
  const atual = $('selPeriodo').value;
  $('selPeriodo').innerHTML = estado.periodos.map((p) =>
    `<option value="${p.id}">${esc(p.semestre)}${p.estaAberto() ? ' (aberto)' : ''}</option>`).join('');
  const padrao = estado.periodos.find((p) => p.estaAberto()) ?? estado.periodos[0];
  if (estado.periodos.some((p) => String(p.id) === atual)) $('selPeriodo').value = atual;
  else if (padrao) $('selPeriodo').value = padrao.id;

  const opcoesCurso = estado.cursos.map((c) => `<option value="${c.id}">${esc(c.nome)}</option>`).join('');
  document.querySelectorAll('.sel-curso').forEach((s) => { s.innerHTML = opcoesCurso; });

  const professores = estado.usuarios.filter((u) => u.tipo === 'professor');
  const opcoesProf = '<option value="">A definir</option>' +
    professores.map((p) => `<option value="${p.id}">${esc(p.nome)}</option>`).join('');
  document.querySelectorAll('.sel-professor').forEach((s) => { s.innerHTML = opcoesProf; });
}

function renderDisciplinas() {
  const professores = estado.usuarios.filter((u) => u.tipo === 'professor');
  const periodo = periodoSelecionado();
  if (!estado.disciplinas.length) {
    $('tabelaDisciplinas').innerHTML = linhaVazia(8, `Nenhuma disciplina no currículo de ${periodo.semestre}.`);
    return;
  }
  $('tabelaDisciplinas').innerHTML = estado.disciplinas.map((d) => {
    const opcoes = '<option value="">A definir</option>' + professores.map((p) =>
      `<option value="${p.id}" ${p.id === d.professorId ? 'selected' : ''}>${esc(p.nome)}</option>`).join('');
    const previsao = d.status === 'aberta'
      ? `<div class="small text-body-secondary">previsão: ${d.avaliarAtivacao()}</div>` : '';
    return `<tr>
      <td class="fw-semibold">${esc(d.codigo)}</td>
      <td>${esc(d.nome)}</td>
      <td><select class="form-select form-select-sm" data-professor="${d.id}">${opcoes}</select></td>
      <td>${d.creditos}</td>
      <td class="text-end">${moeda(d.valor)}</td>
      <td>${d.totalInscritos} / ${d.maxAlunos}</td>
      <td><span class="badge ${BADGE_STATUS[d.status]}">${esc(d.status)}</span>${previsao}</td>
      <td class="text-end"><button class="btn btn-sm btn-outline-danger" data-excluir-disciplina="${d.id}" title="Excluir"><i class="bi bi-trash"></i></button></td>
    </tr>`;
  }).join('');
}

function renderPeriodos() {
  if (!estado.periodos.length) {
    $('tabelaPeriodos').innerHTML = linhaVazia(5, 'Nenhum período cadastrado.');
    return;
  }
  const cor = { aberto: 'text-bg-success', encerrado: 'text-bg-secondary', 'fora do prazo': 'text-bg-warning' };
  $('tabelaPeriodos').innerHTML = estado.periodos.map((p) => `<tr>
      <td class="fw-semibold">${esc(p.semestre)}</td>
      <td>${dataBR(p.dataInicio)}</td>
      <td>${dataBR(p.dataFim)}</td>
      <td><span class="badge ${cor[p.getSituacao()]}">${p.getSituacao()}</span></td>
      <td class="text-end">
        <button class="btn btn-sm btn-warning" data-encerrar="${p.id}" ${p.encerrado ? 'disabled' : ''}>
          <i class="bi bi-lock me-1"></i>Encerrar período
        </button>
        <button class="btn btn-sm btn-outline-danger" data-excluir-periodo="${p.id}" title="Excluir"><i class="bi bi-trash"></i></button>
      </td>
    </tr>`).join('');
}

function renderCursos() {
  $('tabelaCursos').innerHTML = estado.cursos.length
    ? estado.cursos.map((c) => `<tr>
        <td>${esc(c.nome)}</td>
        <td>${c.creditos}</td>
        <td class="text-end"><button class="btn btn-sm btn-outline-danger" data-excluir-curso="${c.id}" title="Excluir"><i class="bi bi-trash"></i></button></td>
      </tr>`).join('')
    : linhaVazia(3, 'Nenhum curso cadastrado.');
}

function renderUsuarios() {
  if (!estado.usuarios.length) {
    $('tabelaUsuarios').innerHTML = linhaVazia(4, 'Nenhum usuário cadastrado.');
    return;
  }
  $('tabelaUsuarios').innerHTML = estado.usuarios.map((u) => {
    const tipos = ['aluno', 'professor', 'secretaria'].map((t) =>
      `<option value="${t}" ${t === u.tipo ? 'selected' : ''}>${t}</option>`).join('');
    const cursos = '<option value="">-</option>' + estado.cursos.map((c) =>
      `<option value="${c.id}" ${c.id === u.curso_id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('');
    const ehEu = u.id === secretaria.id;
    return `<tr>
      <td>${esc(u.nome)}${ehEu ? ' <span class="badge text-bg-light">você</span>' : ''}</td>
      <td>${esc(u.email)}</td>
      <td><select class="form-select form-select-sm" data-tipo-usuario="${u.id}" ${ehEu ? 'disabled' : ''}>${tipos}</select></td>
      <td><select class="form-select form-select-sm" data-curso-usuario="${u.id}" ${u.tipo === 'aluno' ? '' : 'disabled'}>${cursos}</select></td>
    </tr>`;
  }).join('');
}

function renderCobrancas() {
  $('tabelaCobrancas').innerHTML = estado.cobrancas.length
    ? estado.cobrancas.map((c) => `<tr>
        <td>${esc(c.alunoNome)}</td>
        <td class="text-end">${c.getValorFormatado()}</td>
        <td><span class="badge ${c.status === 'paga' ? 'text-bg-success' : 'text-bg-warning'}">${c.status}</span></td>
        <td>${dataBR(c.atualizadoEm)}</td>
        <td class="text-end">${c.status === 'pendente'
          ? `<button class="btn btn-sm btn-outline-success" data-pagar="${c.id}"><i class="bi bi-cash me-1"></i>Registrar pagamento</button>`
          : ''}</td>
      </tr>`).join('')
    : linhaVazia(5, 'Nenhuma cobrança neste semestre.');
}

// ---------------------------------------------------------------- formulários
function dadosDoForm(form) {
  return Object.fromEntries(new FormData(form).entries());
}

$('formCurso').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  try {
    await secretaria.cadastrarCurso(new Curso(dadosDoForm(ev.target)));
    ev.target.reset();
    mostrarMensagem('Curso cadastrado.');
    await carregarTudo();
  } catch (e) { erro(e); }
});

$('formPeriodo').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  try {
    const periodo = await secretaria.abrirPeriodo(new PeriodoMatricula(dadosDoForm(ev.target)));
    ev.target.reset();
    mostrarMensagem(`Período ${periodo.semestre} criado.`);
    await carregarTudo();
    $('selPeriodo').value = periodo.id;
    await carregarDoPeriodo();
  } catch (e) { erro(e); }
});

$('formDisciplina').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const periodo = periodoSelecionado();
  if (!periodo) return erro(new Error('Crie um período de matrículas primeiro.'));
  try {
    const dados = { ...dadosDoForm(ev.target), periodo_id: periodo.id };
    await secretaria.cadastrarDisciplina(new Disciplina(dados));
    ev.target.reset();
    mostrarMensagem('Disciplina adicionada ao currículo.');
    await carregarDoPeriodo();
  } catch (e) { erro(e); }
});

// ---------------------------------------------------------------- ações nas tabelas
$('selPeriodo').addEventListener('change', carregarDoPeriodo);

$('tabelaDisciplinas').addEventListener('change', async (ev) => {
  const sel = ev.target.closest('[data-professor]');
  if (!sel) return;
  const disciplina = estado.disciplinas.find((d) => d.id === Number(sel.dataset.professor));
  try {
    await secretaria.atribuirProfessor(disciplina, sel.value);
    disciplina.professorId = sel.value || null;
    mostrarMensagem('Professor atualizado.');
  } catch (e) { erro(e); }
});

$('tabelaDisciplinas').addEventListener('click', async (ev) => {
  const btn = ev.target.closest('[data-excluir-disciplina]');
  if (!btn || !confirm('Excluir esta disciplina? As matrículas nela também serão removidas.')) return;
  try {
    await secretaria.removerDisciplina(Number(btn.dataset.excluirDisciplina));
    mostrarMensagem('Disciplina excluída.', 'warning');
    await carregarDoPeriodo();
  } catch (e) { erro(e); }
});

$('tabelaPeriodos').addEventListener('click', async (ev) => {
  const btnEnc = ev.target.closest('[data-encerrar]');
  const btnExc = ev.target.closest('[data-excluir-periodo]');
  try {
    if (btnEnc) {
      const periodo = estado.periodos.find((p) => p.id === Number(btnEnc.dataset.encerrar));
      if (!confirm(`Encerrar o período ${periodo.semestre}? Disciplinas com menos de 3 alunos serão canceladas.`)) return;
      const resultado = await comCarregando(btnEnc, () => secretaria.encerrarPeriodo(periodo));
      $('tabelaResultado').innerHTML = resultado.length
        ? resultado.map((r) => `<tr><td>${esc(r.disciplina_nome)}</td><td>${r.qtd_inscritos}</td>
            <td><span class="badge ${BADGE_STATUS[r.situacao]}">${esc(r.situacao)}</span></td></tr>`).join('')
        : linhaVazia(3, 'Nenhuma disciplina no período.');
      bootstrap.Modal.getOrCreateInstance($('modalResultado')).show();
      await carregarTudo();
    } else if (btnExc) {
      if (!confirm('Excluir o período? Todas as disciplinas e matrículas dele serão removidas.')) return;
      await secretaria.removerPeriodo(Number(btnExc.dataset.excluirPeriodo));
      mostrarMensagem('Período excluído.', 'warning');
      await carregarTudo();
    }
  } catch (e) { erro(e); }
});

$('tabelaCursos').addEventListener('click', async (ev) => {
  const btn = ev.target.closest('[data-excluir-curso]');
  if (!btn || !confirm('Excluir este curso? As disciplinas dele também serão removidas.')) return;
  try {
    await secretaria.removerCurso(Number(btn.dataset.excluirCurso));
    mostrarMensagem('Curso excluído.', 'warning');
    await carregarTudo();
  } catch (e) { erro(e); }
});

$('tabelaUsuarios').addEventListener('change', async (ev) => {
  const selTipo = ev.target.closest('[data-tipo-usuario]');
  const selCurso = ev.target.closest('[data-curso-usuario]');
  try {
    if (selTipo) {
      await secretaria.alterarUsuario(selTipo.dataset.tipoUsuario, { tipo: selTipo.value });
      mostrarMensagem('Tipo de usuário atualizado.');
      await carregarTudo();
    } else if (selCurso) {
      await secretaria.alterarUsuario(selCurso.dataset.cursoUsuario, { curso_id: Number(selCurso.value) || null });
      mostrarMensagem('Curso do aluno atualizado.');
    }
  } catch (e) { erro(e); }
});

$('tabelaCobrancas').addEventListener('click', async (ev) => {
  const btn = ev.target.closest('[data-pagar]');
  if (!btn) return;
  const cobranca = estado.cobrancas.find((c) => c.id === Number(btn.dataset.pagar));
  try {
    await secretaria.registrarPagamento(cobranca);
    mostrarMensagem('Pagamento registrado.');
    await carregarDoPeriodo();
  } catch (e) { erro(e); }
});

carregarTudo();
