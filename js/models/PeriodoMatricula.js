export class PeriodoMatricula {
  constructor({ id = null, semestre, data_inicio, data_fim, encerrado = false }) {
    this.id = id;
    this.semestre = semestre;
    this.dataInicio = data_inicio;
    this.dataFim = data_fim;
    this.encerrado = encerrado;
  }

  estaAberto(hoje = new Date()) {
    if (this.encerrado) return false;
    const dia = hoje.toLocaleDateString('sv-SE');
    return dia >= this.dataInicio && dia <= this.dataFim;
  }

  getSituacao() {
    if (this.encerrado) return 'encerrado';
    return this.estaAberto() ? 'aberto' : 'fora do prazo';
  }

  validar() {
    if (!/^\d{4}\/[12]$/.test(this.semestre || '')) {
      throw new Error('Semestre deve estar no formato AAAA/1 ou AAAA/2.');
    }
    if (!this.dataInicio || !this.dataFim) throw new Error('Informe as datas do período.');
    if (this.dataFim < this.dataInicio) throw new Error('A data final deve ser depois da inicial.');
  }

  toRow() {
    return { semestre: this.semestre, data_inicio: this.dataInicio, data_fim: this.dataFim };
  }
}
