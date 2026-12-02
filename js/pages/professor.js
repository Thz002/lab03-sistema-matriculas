import { AuthService } from '../services/AuthService.js';
import { esc, dataBR, erro, montarNavbar, linhaVazia, BADGE_STATUS } from './ui.js';

/** @type {import('../models/Professor.js').Professor} */
const professor = await AuthService.exigirTipo('professor');
montarNavbar(professor);

const $ = (id) => document.getElementById(id);
let disciplinas = [];

async function carregarDisciplinas() {
  try {
    disciplinas = await professor.listarDisciplinas();
    if (!disciplinas.length) {
      $('listaDisciplinas').innerHTML =
        '<div class="list-group-item text-body-secondary">Nenhuma disciplina atribuída a você.</div>';
      return;
    }
    $('listaDisciplinas').innerHTML = disciplinas.map((d) => `
      <button type="button" class="list-group-item list-group-item-action" data-id="${d.id}">
        <div class="d-flex justify-content-between align-items-center">
          <span class="fw-semibold">${esc(d.codigo)}</span>
          <span class="badge ${BADGE_STATUS[d.status]}">${esc(d.status)}</span>
        </div>
        <div>${esc(d.nome)}</div>
        <small class="text-body-secondary">${d.totalInscritos} / ${d.maxAlunos} alunos</small>
      </button>`).join('');
  } catch (e) {
    erro(e);
  }
}

async function mostrarAlunos(disciplina) {
  $('tituloDisciplina').innerHTML = `<i class="bi bi-people me-2"></i>${esc(disciplina.codigo)} · ${esc(disciplina.nome)}`;
  $('tabelaAlunos').innerHTML = linhaVazia(5, 'Carregando…');
  try {
    const matriculas = await professor.listarAlunosMatriculados(disciplina);
    $('badgeTotal').classList.remove('d-none');
    $('badgeTotal').textContent = `${matriculas.length} aluno(s)`;
    $('tabelaAlunos').innerHTML = matriculas.length
      ? matriculas.map((m, i) => `<tr>
          <td>${i + 1}</td>
          <td>${esc(m.alunoNome)}</td>
          <td>${esc(m.alunoEmail)}</td>
          <td>${m.getTipoFormatado()}</td>
          <td>${dataBR(m.criadoEm)}</td>
        </tr>`).join('')
      : linhaVazia(5, 'Nenhum aluno matriculado ainda.');
  } catch (e) {
    erro(e);
  }
}

$('listaDisciplinas').addEventListener('click', (ev) => {
  const item = ev.target.closest('[data-id]');
  if (!item) return;
  document.querySelectorAll('#listaDisciplinas .active').forEach((el) => el.classList.remove('active'));
  item.classList.add('active');
  mostrarAlunos(disciplinas.find((d) => d.id === Number(item.dataset.id)));
});

carregarDisciplinas();
