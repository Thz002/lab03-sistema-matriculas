export class Usuario {
  static TIPOS = ['aluno', 'professor', 'secretaria'];

  constructor({ id, nome, email, tipo, curso_id = null }) {
    this.id = id;
    this.nome = nome;
    this.email = email;
    this.tipo = tipo;
    this.cursoId = curso_id;
  }

  getPaginaInicial() {
    return `${this.tipo}.html`;
  }

  getPrimeiroNome() {
    return (this.nome || '').split(' ')[0];
  }
}
