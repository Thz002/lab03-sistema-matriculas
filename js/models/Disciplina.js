// Disciplina ofertada no currículo de um semestre.
export class Disciplina {
  static MAX_ALUNOS = 60; // ao atingir, as inscrições são encerradas
  static MIN_ALUNOS = 3;  // abaixo disso, é cancelada ao fim do período

  constructor({
    id = null, codigo, nome, curso_id, periodo_id, professor_id = null,
    creditos = 4, valor = 0, total_inscritos = 0, status = 'aberta',
    max_alunos = Disciplina.MAX_ALUNOS, min_alunos = Disciplina.MIN_ALUNOS,
    professor = null,
  }) {
    this.id = id;
    this.codigo = codigo;
    this.nome = nome;
    this.cursoId = curso_id;
    this.periodoId = periodo_id;
    this.professorId = professor_id;
    this.professorNome = professor?.nome ?? null;
    this.creditos = Number(creditos);
    this.valor = Number(valor);
    this.totalInscritos = total_inscritos;
    this.status = status; // 'aberta' | 'ativa' | 'cancelada'
    this.maxAlunos = max_alunos;
    this.minAlunos = min_alunos;
  }

  vagasRestantes() {
    return Math.max(this.maxAlunos - this.totalInscritos, 0);
  }

  temVaga() {
    return this.vagasRestantes() > 0;
  }

  /** Aceita novas matrículas? */
  estaAberta() {
    return this.status === 'aberta' && this.temVaga();
  }

  /** Resultado esperado ao fim do período: 'ativa' (>= 3 alunos) ou 'cancelada'. */
  avaliarAtivacao() {
    return this.totalInscritos >= this.minAlunos ? 'ativa' : 'cancelada';
  }

  validar() {
    if (!this.codigo?.trim() || !this.nome?.trim()) throw new Error('Informe código e nome da disciplina.');
    if (!this.cursoId) throw new Error('Selecione o curso.');
    if (!this.periodoId) throw new Error('Selecione o semestre.');
    if (!Number.isInteger(this.creditos) || this.creditos <= 0) throw new Error('Créditos inválidos.');
    if (Number.isNaN(this.valor) || this.valor < 0) throw new Error('Valor inválido.');
  }

  toRow() {
    return {
      codigo: this.codigo.trim().toUpperCase(),
      nome: this.nome.trim(),
      curso_id: Number(this.cursoId),
      periodo_id: Number(this.periodoId),
      professor_id: this.professorId || null,
      creditos: this.creditos,
      valor: this.valor,
    };
  }
}
