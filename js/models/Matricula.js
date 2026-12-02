import { Disciplina } from './Disciplina.js';

// Inscrição de um aluno em uma disciplina.
export class Matricula {
  static LIMITE_OBRIGATORIAS = 4; // 1ª opção
  static LIMITE_OPTATIVAS = 2;    // alternativas

  constructor({ id = null, aluno_id, disciplina_id, tipo, criado_em = null, disciplina = null, aluno = null }) {
    this.id = id;
    this.alunoId = aluno_id;
    this.disciplinaId = disciplina_id;
    this.tipo = tipo; // 'obrigatoria' | 'optativa'
    this.criadoEm = criado_em;
    this.disciplina = disciplina ? new Disciplina(disciplina) : null;
    this.alunoNome = aluno?.nome ?? null;
    this.alunoEmail = aluno?.email ?? null;
  }

  static limitePorTipo(tipo) {
    return tipo === 'obrigatoria' ? Matricula.LIMITE_OBRIGATORIAS : Matricula.LIMITE_OPTATIVAS;
  }

  /**
   * Confere as regras antes de enviar ao banco (o banco confere de novo no trigger).
   * @param {Matricula[]} atuais matrículas do aluno no mesmo semestre
   */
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
