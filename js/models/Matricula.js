import { Disciplina } from './Disciplina.js';

export class Matricula {
  static LIMITE_OBRIGATORIAS = 4;
  static LIMITE_OPTATIVAS = 2;

  constructor({ id = null, aluno_id, disciplina_id, tipo, criado_em = null, disciplina = null, aluno = null }) {
    this.id = id;
    this.alunoId = aluno_id;
    this.disciplinaId = disciplina_id;
    this.tipo = tipo;
    this.criadoEm = criado_em;
    this.disciplina = disciplina ? new Disciplina(disciplina) : null;
    this.alunoNome = aluno?.nome ?? null;
    this.alunoEmail = aluno?.email ?? null;
  }

  static limitePorTipo(tipo) {
    return tipo === 'obrigatoria' ? Matricula.LIMITE_OBRIGATORIAS : Matricula.LIMITE_OPTATIVAS;
  }

  static verificarLimites(tipo, atuais) {
    const qtd = atuais.filter((m) => m.tipo === tipo).length;
    if (qtd >= Matricula.limitePorTipo(tipo)) {
      const rotulo = tipo === 'obrigatoria' ? 'obrigatórias' : 'optativas';
      throw new Error(`Você já tem ${qtd} disciplinas ${rotulo}. Limite: ${Matricula.limitePorTipo(tipo)}.`);
    }
  }

  getTipoFormatado() {
    return this.tipo === 'obrigatoria' ? 'Obrigatória' : 'Optativa';
  }

  toRow() {
    return { aluno_id: this.alunoId, disciplina_id: this.disciplinaId, tipo: this.tipo };
  }
}
