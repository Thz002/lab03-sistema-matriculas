import { supabase } from '../supabaseClient.js';
import { Matricula } from '../models/Matricula.js';
import { verificar } from './util.js';

export const MatriculaService = {
  async listarDoAluno(alunoId, periodoId) {
    const rows = verificar(
      await supabase
        .from('matriculas')
        .select('*, disciplina:disciplinas!inner(*, professor:perfis(nome))')
        .eq('aluno_id', alunoId)
        .eq('disciplina.periodo_id', periodoId)
        .order('criado_em'),
    );
    return rows.map((r) => new Matricula(r));
  },

  async listarPorDisciplina(disciplinaId) {
    const rows = verificar(
      await supabase
        .from('matriculas')
        .select('*, aluno:perfis(nome, email)')
        .eq('disciplina_id', disciplinaId)
        .order('criado_em'),
    );
    return rows
      .map((r) => new Matricula(r))
      .sort((a, b) => (a.alunoNome || '').localeCompare(b.alunoNome || ''));
  },

  async criar(matricula) {
    const row = verificar(
      await supabase.from('matriculas').insert(matricula.toRow()).select().single(),
    );
    return new Matricula(row);
  },

  async cancelar(id) {
    verificar(await supabase.from('matriculas').delete().eq('id', id));
  },
};
