import { supabase } from '../supabaseClient.js';
import { Aluno } from '../models/Aluno.js';
import { Professor } from '../models/Professor.js';
import { Secretaria } from '../models/Secretaria.js';
import { UsuarioService } from './UsuarioService.js';

const CLASSES = { aluno: Aluno, professor: Professor, secretaria: Secretaria };
export const PAGINA_LOGIN = 'index.html';

export const AuthService = {
  /** Login com e-mail e senha (Supabase Auth). Devolve Aluno, Professor ou Secretaria. */
  async login(email, senha) {
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    if (error) throw new Error('E-mail ou senha inválidos.');
    return this.getUsuarioAtual();
  },

  /**
   * Cadastro de aluno. O trigger `handle_new_user` cria o perfil (tipo 'aluno');
   * professores e secretaria são definidos pela secretaria.
   * Se o projeto exigir confirmação de e-mail, `session` volta null.
   */
  async cadastrar({ nome, email, senha, cpf, nascimento, celular }) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password: senha,
      options: {
        data: { nome, cpf, nascimento, celular },
        emailRedirectTo: new URL(PAGINA_LOGIN, window.location.href).href,
      },
    });
    if (error) {
      if (/already registered/i.test(error.message)) throw new Error('Este e-mail já está cadastrado.');
      if (/password/i.test(error.message)) throw new Error('Senha fraca: use 8+ caracteres, com número e letra maiúscula.');
      throw new Error(error.message);
    }
    return data;
  },

  async recuperarSenha(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: new URL(PAGINA_LOGIN, window.location.href).href,
    });
    if (error) throw new Error(error.message);
  },

  async logout() {
    await supabase.auth.signOut();
    window.location.href = PAGINA_LOGIN;
  },

  /** Usuário logado já instanciado na classe certa, ou null. */
  async getUsuarioAtual() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return null;
    const perfil = await UsuarioService.obterPerfil(session.user.id);
    if (!perfil) return null;
    const Classe = CLASSES[perfil.tipo];
    return Classe ? new Classe(perfil) : null;
  },

  redirecionarPorTipo(usuario) {
    window.location.href = usuario.getPaginaInicial();
  },

  /**
   * Protege uma página: sem login volta para o login; tipo errado vai para a página certa.
   * @param {'aluno'|'professor'|'secretaria'} tipo
   */
  async exigirTipo(tipo) {
    const usuario = await this.getUsuarioAtual();
    if (!usuario) {
      window.location.href = PAGINA_LOGIN;
      return new Promise(() => {}); // interrompe o carregamento da página
    }
    if (usuario.tipo !== tipo) {
      this.redirecionarPorTipo(usuario);
      return new Promise(() => {});
    }
    return usuario;
  },
};
