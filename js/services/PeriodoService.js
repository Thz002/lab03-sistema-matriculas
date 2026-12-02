import { supabase } from '../supabaseClient.js';
import { PeriodoMatricula } from '../models/PeriodoMatricula.js';
import { verificar } from './util.js';

export const PeriodoService = {
  async listar() {
    const rows = verificar(
      await supabase.from('periodos_matricula').select('*').order('data_inicio', { ascending: false }),
    );
    return rows.map((r) => new PeriodoMatricula(r));
  },

  /** O período aberto hoje; se não houver, o mais recente (ou null). */
  async obterAtual() {
    const periodos = await this.listar();
    return periodos.find((p) => p.estaAberto()) ?? periodos[0] ?? null;
  },

  /** @param {PeriodoMatricula} periodo */
  async criar(periodo) {
    periodo.validar();
    const row = verificar(
      await supabase.from('periodos_matricula').insert(periodo.toRow()).select().single(),
    );
    return new PeriodoMatricula(row);
  },

  async excluir(id) {
    verificar(await supabase.from('periodos_matricula').delete().eq('id', id));
  },

  /**
   * Encerra o período: disciplinas com >= 3 alunos ficam ativas, as demais são canceladas.
   * @returns {Promise<{disciplina_nome: string, qtd_inscritos: number, situacao: string}[]>}
   */
  async encerrar(id) {
    return verificar(await supabase.rpc('encerrar_periodo', { p_periodo: id }));
  },
};
