import { supabase } from '../supabaseClient.js';
import { Aluno } from '../models/Aluno.js';
import { Professor } from '../models/Professor.js';
import { Secretaria } from '../models/Secretaria.js';
import { UsuarioService } from './UsuarioService.js';

const CLASSES = { aluno: Aluno, professor: Professor, secretaria: Secretaria };
export const PAGINA_LOGIN = 'index.html';

export const AuthService = {
  async login(email, senha) {
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    if (error) throw new Error('E-mail ou senha inválidos.');
    return this.getUsuarioAtual();
  },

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

  async exigirTipo(tipo) {
    const usuario = await this.getUsuarioAtual();
    if (!usuario) {
      window.location.href = PAGINA_LOGIN;
      return new Promise(() => {});
    }
    if (usuario.tipo !== tipo) {
      this.redirecionarPorTipo(usuario);
      return new Promise(() => {});
    }
    return usuario;
  },
};
