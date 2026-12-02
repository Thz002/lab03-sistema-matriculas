import { Usuario } from './Usuario.js';
import { DisciplinaService } from '../services/DisciplinaService.js';
import { MatriculaService } from '../services/MatriculaService.js';

export class Professor extends Usuario {
  constructor(dados) {
    super({ ...dados, tipo: 'professor' });
  }

  async listarDisciplinas() {
    return DisciplinaService.listarPorProfessor(this.id);
  }

  /** @param {import('./Disciplina.js').Disciplina} disciplina */
  async listarAlunosMatriculados(disciplina) {
    return MatriculaService.listarPorDisciplina(disciplina.id);
  }
}
