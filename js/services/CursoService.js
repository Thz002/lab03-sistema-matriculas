import { supabase } from '../supabaseClient.js';
import { Curso } from '../models/Curso.js';
import { verificar } from './util.js';

export const CursoService = {
  async listar() {
    const rows = verificar(await supabase.from('cursos').select('*').order('nome'));
    return rows.map((r) => new Curso(r));
  },

  /** @param {Curso} curso */
  async criar(curso) {
    curso.validar();
    const row = verificar(await supabase.from('cursos').insert(curso.toRow()).select().single());
    return new Curso(row);
  },

  async excluir(id) {
    verificar(await supabase.from('cursos').delete().eq('id', id));
  },
};
