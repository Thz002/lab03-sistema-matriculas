import { supabase } from '../supabaseClient.js';
import { Cobranca } from '../models/Cobranca.js';
import { verificar } from './util.js';

// Sistema de cobranças. É notificado pelo banco: a cada matrícula/cancelamento,
// o trigger `apos_matricula` chama `recalcular_cobranca` e atualiza a tabela.
// Aqui ficam as consultas e ações feitas pela interface.
export const SistemaCobrancas = {
  async obterDoAluno(alunoId, periodoId) {
    const row = verificar(
      await supabase
        .from('cobrancas')
        .select('*')
        .eq('aluno_id', alunoId)
        .eq('periodo_id', periodoId)
        .maybeSingle(),
    );
    return row ? new Cobranca(row) : null;
  },

  async listarPorPeriodo(periodoId) {
    const rows = verificar(
      await supabase
        .from('cobrancas')
        .select('*, aluno:perfis(nome), periodo:periodos_matricula(semestre)')
        .eq('periodo_id', periodoId)
        .order('atualizado_em', { ascending: false }),
    );
    return rows.map((r) => new Cobranca(r));
  },

  async marcarComoPaga(id) {
    verificar(await supabase.from('cobrancas').update({ status: 'paga' }).eq('id', id));
  },
};
