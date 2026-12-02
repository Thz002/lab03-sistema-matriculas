// Funções de interface compartilhadas pelas páginas.
import { AuthService } from '../services/AuthService.js';
import { Cobranca } from '../models/Cobranca.js';

export const moeda = (v) => Cobranca.formatarMoeda(v);

export function dataBR(iso) {
  if (!iso) return '-';
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

/** Escapa texto vindo do banco antes de colocar em innerHTML. */
export function esc(texto) {
  return String(texto ?? '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

/** Toast do Bootstrap no canto da tela. tipo: success | danger | warning | info */
export function mostrarMensagem(texto, tipo = 'success') {
  let area = document.getElementById('toastArea');
  if (!area) {
    area = document.createElement('div');
    area.id = 'toastArea';
    area.className = 'toast-container position-fixed bottom-0 end-0 p-3';
    document.body.appendChild(area);
  }
  const el = document.createElement('div');
  el.className = `toast align-items-center text-bg-${tipo} border-0`;
  el.setAttribute('role', 'alert');
  el.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">${esc(texto)}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Fechar"></button>
    </div>`;
  area.appendChild(el);
  const toast = new bootstrap.Toast(el, { delay: 4500 });
  el.addEventListener('hidden.bs.toast', () => el.remove());
  toast.show();
}

export const erro = (e) => mostrarMensagem(e.message || String(e), 'danger');

/** Preenche o nome do usuário na navbar e liga o botão Sair. */
export function montarNavbar(usuario) {
  document.getElementById('nomeUsuario').textContent = usuario.nome;
  document.getElementById('btnSair').addEventListener('click', () => AuthService.logout());
}

/** Desabilita o botão enquanto a ação roda (evita clique duplo). */
export async function comCarregando(botao, acao) {
  const original = botao.innerHTML;
  botao.disabled = true;
  botao.innerHTML = '<span class="spinner-border spinner-border-sm" aria-hidden="true"></span>';
  try {
    return await acao();
  } finally {
    botao.disabled = false;
    botao.innerHTML = original;
  }
}

export function linhaVazia(colunas, texto) {
  return `<tr><td colspan="${colunas}" class="text-center text-body-secondary py-4">${esc(texto)}</td></tr>`;
}

export const BADGE_STATUS = {
  aberta: 'text-bg-primary',
  ativa: 'text-bg-success',
  cancelada: 'text-bg-secondary',
};
