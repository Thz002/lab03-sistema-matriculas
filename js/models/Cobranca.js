// Cobrança gerada pelo sistema de cobranças a partir das matrículas do semestre.
export class Cobranca {
  constructor({ id = null, aluno_id, periodo_id, valor_total = 0, status = 'pendente', atualizado_em = null, aluno = null, periodo = null }) {
    this.id = id;
    this.alunoId = aluno_id;
    this.periodoId = periodo_id;
    this.valorTotal = Number(valor_total);
    this.status = status; // 'pendente' | 'paga'
    this.atualizadoEm = atualizado_em;
    this.alunoNome = aluno?.nome ?? null;
    this.semestre = periodo?.semestre ?? null;
  }

  getValorFormatado() {
    return Cobranca.formatarMoeda(this.valorTotal);
  }

  static formatarMoeda(valor) {
    return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
}
