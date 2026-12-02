import { supabase } from '../supabaseClient.js';
import { verificar } from './util.js';

// Acesso à tabela `perfis` (dados extras dos usuários do Supabase Auth).
export const UsuarioService = {
  async obterPerfil(id) {
    return verificar(await supabase.from('perfis').select('*').eq('id', id).maybeSingle());
  },

  async listar(tipo = null) {
    let query = supabase.from('perfis').select('*').order('nome');
    if (tipo) query = query.eq('tipo', tipo);
    return verificar(await query);
  },

  /** Secretaria altera tipo e/ou curso de um usuário. */
  async atualizar(id, { tipo, curso_id }) {
    const dados = {};
    if (tipo !== undefined) dados.tipo = tipo;
    if (curso_id !== undefined) dados.curso_id = curso_id || null;
    verificar(await supabase.from('perfis').update(dados).eq('id', id));
  },
};
