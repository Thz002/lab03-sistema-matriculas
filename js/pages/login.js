import { AuthService } from '../services/AuthService.js';

const $ = (id) => document.getElementById(id);

// Já está logado? Vai direto para a página do seu perfil.
const usuarioLogado = await AuthService.getUsuarioAtual().catch(() => null);
if (usuarioLogado) AuthService.redirecionarPorTipo(usuarioLogado);

// ------------------------------------------------------------ utilidades
function alerta(el, texto, tipo = 'danger') {
  el.className = `alert auth-alert alert-${tipo}`;
  el.textContent = texto;
}
const limparAlerta = (el) => el.classList.add('d-none');

async function comCarregando(botao, acao) {
  const original = botao.innerHTML;
  botao.disabled = true;
  botao.innerHTML = '<span class="spinner-border spinner-border-sm" aria-hidden="true"></span> Aguarde…';
  try {
    return await acao();
  } finally {
    botao.disabled = false;
    botao.innerHTML = original;
  }
}

function mostrarTela(qual) {
  $('telaLogin').classList.toggle('d-none', qual !== 'login');
  $('telaCadastro').classList.toggle('d-none', qual !== 'cadastro');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.querySelectorAll('[data-mostrar-senha]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const input = btn.parentElement.querySelector('input');
    const mostrar = input.type === 'password';
    input.type = mostrar ? 'text' : 'password';
    btn.innerHTML = `<i class="bi bi-eye${mostrar ? '-slash' : ''}"></i>`;
  });
});

// ------------------------------------------------------------ login
$('formLogin').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const form = ev.target;
  const email = form.email.value.trim();
  const senha = form.senha.value;
  if (!email || !senha) return alerta($('alertaLogin'), 'Informe e-mail e senha.');

  try {
    const usuario = await comCarregando(form.querySelector('[type=submit]'), () => AuthService.login(email, senha));
    if (!usuario) throw new Error('Seu perfil ainda não foi configurado. Procure a secretaria.');
    AuthService.redirecionarPorTipo(usuario);
  } catch (e) {
    alerta($('alertaLogin'), e.message);
  }
});

$('btnEsqueci').addEventListener('click', async () => {
  const email = $('formLogin').email.value.trim();
  if (!email) return alerta($('alertaLogin'), 'Digite seu e-mail no campo acima para recuperar a senha.', 'warning');
  try {
    await AuthService.recuperarSenha(email);
    alerta($('alertaLogin'), `Se o e-mail ${email} estiver cadastrado, você vai receber um link para redefinir a senha.`, 'info');
  } catch (e) {
    alerta($('alertaLogin'), e.message);
  }
});

// ------------------------------------------------------------ cadastro (2 etapas)
let etapa = 1;

function irParaEtapa(n) {
  etapa = n;
  $('etapa1').classList.toggle('d-none', n !== 1);
  $('etapa2').classList.toggle('d-none', n !== 2);
  $('barraEtapa2').classList.toggle('active', n === 2);
  $('textoEtapa').textContent = `Etapa ${n} de 2`;
  $('tituloCadastro').textContent = n === 1 ? 'Vamos começar' : 'Proteja seu acesso';
  $('textoCadastro').textContent = n === 1
    ? 'Preencha seus dados pessoais para iniciar sua jornada.'
    : 'Defina seus dados de acesso e confirme os termos.';
  $('btnCadastro').innerHTML = `${n === 1 ? 'Continuar' : 'Criar conta'} <i class="bi bi-arrow-right"></i>`;
  atualizarBotaoCadastro();
  limparAlerta($('alertaCadastro'));
}

const mascaraCPF = (v) => v.replace(/\D/g, '').slice(0, 11)
  .replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
const mascaraCelular = (v) => v.replace(/\D/g, '').slice(0, 11)
  .replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d{1,4})$/, '$1-$2');

$('formCadastro').cpf.addEventListener('input', (e) => { e.target.value = mascaraCPF(e.target.value); });
$('formCadastro').celular.addEventListener('input', (e) => { e.target.value = mascaraCelular(e.target.value); });

function regrasSenha(senha) {
  return { tamanho: senha.length >= 8, numero: /\d/.test(senha), maiuscula: /[A-Z]/.test(senha) };
}

function atualizarBotaoCadastro() {
  const senha = $('formCadastro').senha.value;
  const regras = regrasSenha(senha);
  document.querySelectorAll('#regrasSenha [data-regra]').forEach((el) => {
    el.classList.toggle('valid', regras[el.dataset.regra]);
  });
  const senhaOk = Object.values(regras).every(Boolean);
  $('btnCadastro').disabled = etapa === 2 && !($('aceite').checked && senhaOk);
}
$('formCadastro').senha.addEventListener('input', atualizarBotaoCadastro);
$('aceite').addEventListener('change', atualizarBotaoCadastro);

function validarEtapa1(form) {
  if (form.nome.value.trim().split(/\s+/).length < 2) return 'Informe seu nome completo.';
  if (form.cpf.value.replace(/\D/g, '').length !== 11) return 'CPF deve ter 11 dígitos.';
  if (!form.nascimento.value) return 'Informe a data de nascimento.';
  if (form.celular.value.replace(/\D/g, '').length < 10) return 'Celular inválido.';
  return null;
}

$('formCadastro').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const form = ev.target;

  if (etapa === 1) {
    const erro = validarEtapa1(form);
    if (erro) return alerta($('alertaCadastro'), erro);
    return irParaEtapa(2);
  }

  const email = form.email.value.trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return alerta($('alertaCadastro'), 'Informe um e-mail válido.');

  try {
    const resultado = await comCarregando($('btnCadastro'), () => AuthService.cadastrar({
      nome: form.nome.value.trim(),
      email,
      senha: form.senha.value,
      cpf: form.cpf.value,
      nascimento: form.nascimento.value,
      celular: form.celular.value,
    }));

    if (resultado.session) {
      const usuario = await AuthService.getUsuarioAtual();
      if (usuario) return AuthService.redirecionarPorTipo(usuario);
    }
    form.reset();
    irParaEtapa(1);
    mostrarTela('login');
    alerta($('alertaLogin'), 'Conta criada! Confirme seu cadastro pelo link enviado ao seu e-mail e depois faça login.', 'success');
  } catch (e) {
    alerta($('alertaCadastro'), e.message);
  }
});

// ------------------------------------------------------------ navegação
$('btnIrCadastro').addEventListener('click', () => { irParaEtapa(1); mostrarTela('cadastro'); });
$('btnIrLogin').addEventListener('click', () => mostrarTela('login'));
$('btnVoltar').addEventListener('click', () => (etapa === 2 ? irParaEtapa(1) : mostrarTela('login')));
