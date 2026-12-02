import { supabase } from '../supabaseClient.js';
import { Disciplina } from '../models/Disciplina.js';
import { verificar } from './util.js';

const CAMPOS = '*, professor:perfis(nome)';

export const DisciplinaService = {
  async listarPorPeriodo(periodoId) {
    const rows = verificar(
      await supabase.from('disciplinas').select(CAMPOS).eq('periodo_id', periodoId).order('codigo'),
    );
    return rows.map((r) => new Disciplina(r));
  },

  async listarPorProfessor(professorId) {
    const rows = verificar(
      await supabase.from('disciplinas').select(CAMPOS).eq('professor_id', professorId).order('codigo'),
    );
    return rows.map((r) => new Disciplina(r));
  },

  /** @param {Disciplina} disciplina */
  async criar(disciplina) {
    disciplina.validar();
    const row = verificar(
      await supabase.from('disciplinas').insert(disciplina.toRow()).select(CAMPOS).single(),
    );
    return new Disciplina(row);
  },

  async atribuirProfessor(disciplinaId, professorId) {
    verificar(
      await supabase.from('disciplinas').update({ professor_id: professorId || null }).eq('id', disciplinaId),
    );
  },

  async excluir(id) {
    verificar(await supabase.from('disciplinas').delete().eq('id', id));
  },
};
