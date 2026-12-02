import { AuthService } from '../services/AuthService.js';
import { PeriodoService } from '../services/PeriodoService.js';
import { DisciplinaService } from '../services/DisciplinaService.js';
import { Matricula } from '../models/Matricula.js';
import {
  esc, moeda, dataBR, mostrarMensagem, erro, montarNavbar, comCarregando, linhaVazia, BADGE_STATUS,
} from './ui.js';

const aluno = await AuthService.exigirTipo('aluno');
montarNavbar(aluno);

let periodo = null;
let disciplinas = [];
let matriculas = [];

const $ = (id) => document.getElementById(id);

async function carregar() {
  try {
    periodo = await PeriodoService.obterAtual();
    if (!periodo) {
      $('infoPeriodo').textContent = 'Nenhum período de matrículas cadastrado.';
      $('tabelaMinhas').innerHTML = linhaVazia(7, 'Sem período cadastrado.');
      $('tabelaOfertadas').innerHTML = linhaVazia(7, 'Sem período cadastrado.');
      return;
    }
    [disciplinas, matriculas] = await Promise.all([
      DisciplinaService.listarPorPeriodo(periodo.id),
      aluno.listarMatriculas(periodo),
    ]);
    const cobranca = await aluno.consultarCobranca(periodo);
    renderPeriodo();
    renderResumo(cobranca);
    renderMinhas();
    renderOfertadas();
  } catch (e) {
    erro(e);
  }
}

function renderPeriodo() {
  const aberto = periodo.estaAberto();
  $('infoPeriodo').textContent =
    `Semestre ${periodo.semestre} · matrículas de ${dataBR(periodo.dataInicio)} a ${dataBR(periodo.dataFim)}`;
  $('badgePeriodo').className = `badge fs-6 ${aberto ? 'text-bg-success' : 'text-bg-secondary'}`;
  $('badgePeriodo').textContent = aberto ? 'Período aberto' : `Período ${periodo.getSituacao()}`;

  const alerta = $('alertaPeriodo');
  alerta.classList.toggle('d-none', aberto);
  alerta.textContent = aberto ? '' : 'O período de matrículas não está aberto. Não é possível matricular nem cancelar.';
}

function renderResumo(cobranca) {
  const obrig = matriculas.filter((m) => m.tipo === 'obrigatoria').length;
  const opt = matriculas.filter((m) => m.tipo === 'optativa').length;
  $('qtdObrigatorias').textContent = obrig;
  $('qtdOptativas').textContent = opt;
  $('barObrigatorias').style.width = `${(obrig / Matricula.LIMITE_OBRIGATORIAS) * 100}%`;
  $('barOptativas').style.width = `${(opt / Matricula.LIMITE_OPTATIVAS) * 100}%`;

  $('valorCobranca').textContent = cobranca ? cobranca.getValorFormatado() : moeda(0);
  $('statusCobranca').textContent = cobranca
    ? `Status: ${cobranca.status} · enviada ao sistema de cobranças`
    : 'Nenhuma cobrança gerada';
}

function renderMinhas() {
  if (!matriculas.length) {
    $('tabelaMinhas').innerHTML = linhaVazia(7, 'Você ainda não se matriculou em nenhuma disciplina.');
    return;
  }
  const aberto = periodo.estaAberto();
  $('tabelaMinhas').innerHTML = matriculas.map((m) => {
    const d = m.disciplina;
    return `<tr>
      <td class="fw-semibold">${esc(d.codigo)}</td>
      <td>${esc(d.nome)}</td>
      <td>${esc(d.professorNome ?? 'A definir')}</td>
      <td><span class="badge ${m.tipo === 'obrigatoria' ? 'text-bg-primary' : 'text-bg-info'}">${m.getTipoFormatado()}</span></td>
      <td><span class="badge ${BADGE_STATUS[d.status]}">${esc(d.status)}</span></td>
      <td class="text-end">${moeda(d.valor)}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-danger" data-cancelar="${m.id}" ${aberto ? '' : 'disabled'}>
          <i class="bi bi-x-circle me-1"></i>Cancelar
        </button>
      </td>
    </tr>`;
  }).join('');
}

function renderOfertadas() {
  const termo = $('busca').value.trim().toLowerCase();
  const lista = disciplinas.filter((d) =>
    !termo || d.nome.toLowerCase().includes(termo) || d.codigo.toLowerCase().includes(termo));

  if (!lista.length) {
    $('tabelaOfertadas').innerHTML = linhaVazia(7, 'Nenhuma disciplina encontrada.');
    return;
  }

  const aberto = periodo.estaAberto();
  const qtd = (tipo) => matriculas.filter((m) => m.tipo === tipo).length;
  const cheioObrig = qtd('obrigatoria') >= Matricula.LIMITE_OBRIGATORIAS;
  const cheioOpt = qtd('optativa') >= Matricula.LIMITE_OPTATIVAS;

  $('tabelaOfertadas').innerHTML = lista.map((d) => {
    const jaMatriculado = matriculas.some((m) => m.disciplinaId === d.id);
    const pct = Math.round((d.totalInscritos / d.maxAlunos) * 100);
    const podeMatricular = aberto && d.estaAberta() && !jaMatriculado;

    let acoes;
    if (jaMatriculado) {
      acoes = '<span class="badge text-bg-success"><i class="bi bi-check2 me-1"></i>Matriculado</span>';
    } else if (!d.temVaga()) {
      acoes = '<span class="badge text-bg-danger">Lotada</span>';
    } else if (d.status !== 'aberta') {
      acoes = `<span class="badge ${BADGE_STATUS[d.status]}">${esc(d.status)}</span>`;
    } else {
      const dica = (cheio, limite) => (!aberto ? 'Período de matrículas fechado'
        : cheio ? `Limite de ${limite} atingido` : '');
      acoes = `<div class="btn-group btn-group-sm">
        <button class="btn btn-primary" data-matricular="${d.id}" data-tipo="obrigatoria" title="${dica(cheioObrig, '4 obrigatórias')}" ${podeMatricular && !cheioObrig ? '' : 'disabled'}>Obrigatória</button>
        <button class="btn btn-outline-primary" data-matricular="${d.id}" data-tipo="optativa" title="${dica(cheioOpt, '2 optativas')}" ${podeMatricular && !cheioOpt ? '' : 'disabled'}>Optativa</button>
      </div>`;
    }

    return `<tr>
      <td class="fw-semibold">${esc(d.codigo)}</td>
      <td>${esc(d.nome)}</td>
      <td>${esc(d.professorNome ?? 'A definir')}</td>
      <td>${d.creditos}</td>
      <td class="text-end">${moeda(d.valor)}</td>
      <td>
        <div class="small">${d.vagasRestantes()} de ${d.maxAlunos}</div>
        <div class="progress progress-vagas"><div class="progress-bar ${pct >= 90 ? 'bg-danger' : ''}" style="width:${pct}%"></div></div>
      </td>
      <td class="text-end">${acoes}</td>
    </tr>`;
  }).join('');
}

$('busca').addEventListener('input', renderOfertadas);

$('tabelaOfertadas').addEventListener('click', async (ev) => {
  const btn = ev.target.closest('[data-matricular]');
  if (!btn) return;
  const disciplina = disciplinas.find((d) => d.id === Number(btn.dataset.matricular));
  const tipo = btn.dataset.tipo;
  try {
    await comCarregando(btn, () => aluno.matricular(disciplina, tipo, periodo, matriculas));
    mostrarMensagem(`Matrícula em ${disciplina.nome} realizada!`);
    await carregar();
  } catch (e) {
    erro(e);
  }
});

$('tabelaMinhas').addEventListener('click', async (ev) => {
  const btn = ev.target.closest('[data-cancelar]');
  if (!btn) return;
  const matricula = matriculas.find((m) => m.id === Number(btn.dataset.cancelar));
  if (!confirm(`Cancelar a matrícula em ${matricula.disciplina.nome}?`)) return;
  try {
    await comCarregando(btn, () => aluno.cancelarMatricula(matricula, periodo));
    mostrarMensagem('Matrícula cancelada.', 'warning');
    await carregar();
  } catch (e) {
    erro(e);
  }
});

carregar();
