import { Usuario } from './Usuario.js';
import { Matricula } from './Matricula.js';
import { MatriculaService } from '../services/MatriculaService.js';
import { SistemaCobrancas } from '../services/SistemaCobrancas.js';

export class Aluno extends Usuario {
  constructor(dados) {
    super({ ...dados, tipo: 'aluno' });
  }

  async listarMatriculas(periodo) {
    return MatriculaService.listarDoAluno(this.id, periodo.id);
  }

  async matricular(disciplina, tipo, periodo, matriculasAtuais) {
    if (!periodo.estaAberto()) throw new Error('O período de matrículas não está aberto.');
    if (!disciplina.estaAberta()) throw new Error('Inscrições encerradas para esta disciplina.');
    if (matriculasAtuais.some((m) => m.disciplinaId === disciplina.id)) {
      throw new Error('Você já está matriculado nesta disciplina.');
    }
    Matricula.verificarLimites(tipo, matriculasAtuais);

    const matricula = new Matricula({ aluno_id: this.id, disciplina_id: disciplina.id, tipo });
    return MatriculaService.criar(matricula);
  }

  async cancelarMatricula(matricula, periodo) {
    if (!periodo.estaAberto()) throw new Error('Cancelamentos só podem ser feitos durante o período de matrículas.');
    await MatriculaService.cancelar(matricula.id);
  }

  async consultarCobranca(periodo) {
    return SistemaCobrancas.obterDoAluno(this.id, periodo.id);
  }
}
