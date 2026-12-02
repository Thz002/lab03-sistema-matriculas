// Classe base de todos os usuários (autenticados pelo Supabase Auth).
export class Usuario {
  static TIPOS = ['aluno', 'professor', 'secretaria'];

  /**
   * @param {{id: string, nome: string, email: string, tipo: string, curso_id?: number}} dados
   */
  constructor({ id, nome, email, tipo, curso_id = null }) {
    this.id = id;
    this.nome = nome;
    this.email = email;
    this.tipo = tipo;
    this.cursoId = curso_id;
  }

  /** Página inicial de cada tipo de usuário. */
  getPaginaInicial() {
    return `${this.tipo}.html`;
  }

  getPrimeiroNome() {
    return (this.nome || '').split(' ')[0];
  }
}
