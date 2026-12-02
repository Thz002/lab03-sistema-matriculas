export class Curso {
  constructor({ id = null, nome, creditos }) {
    this.id = id;
    this.nome = nome;
    this.creditos = Number(creditos);
    this.disciplinas = [];
  }

  adicionarDisciplina(disciplina) {
    this.disciplinas.push(disciplina);
  }

  validar() {
    if (!this.nome || !this.nome.trim()) throw new Error('Informe o nome do curso.');
    if (!Number.isInteger(this.creditos) || this.creditos <= 0) {
      throw new Error('O número de créditos deve ser um inteiro positivo.');
    }
  }

  toRow() {
    return { nome: this.nome.trim(), creditos: this.creditos };
  }
}
