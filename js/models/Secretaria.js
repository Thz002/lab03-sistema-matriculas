import { Usuario } from './Usuario.js';
import { CursoService } from '../services/CursoService.js';
import { DisciplinaService } from '../services/DisciplinaService.js';
import { PeriodoService } from '../services/PeriodoService.js';
import { UsuarioService } from '../services/UsuarioService.js';
import { SistemaCobrancas } from '../services/SistemaCobrancas.js';

// A secretaria gera o currículo de cada semestre e mantém cursos, disciplinas,
// professores e alunos.
export class Secretaria extends Usuario {
  constructor(dados) {
    super({ ...dados, tipo: 'secretaria' });
  }

  // --- Cursos ---
  cadastrarCurso(curso) { return CursoService.criar(curso); }
  removerCurso(id) { return CursoService.excluir(id); }

  // --- Currículo do semestre ---
  abrirPeriodo(periodo) { return PeriodoService.criar(periodo); }
  removerPeriodo(id) { return PeriodoService.excluir(id); }
  encerrarPeriodo(periodo) { return PeriodoService.encerrar(periodo.id); }

  cadastrarDisciplina(disciplina) { return DisciplinaService.criar(disciplina); }
  atribuirProfessor(disciplina, professorId) { return DisciplinaService.atribuirProfessor(disciplina.id, professorId); }
  removerDisciplina(id) { return DisciplinaService.excluir(id); }

  // --- Alunos e professores ---
  listarUsuarios() { return UsuarioService.listar(); }
  alterarUsuario(id, dados) { return UsuarioService.atualizar(id, dados); }

  // --- Cobranças ---
  listarCobrancas(periodo) { return SistemaCobrancas.listarPorPeriodo(periodo.id); }
  registrarPagamento(cobranca) { return SistemaCobrancas.marcarComoPaga(cobranca.id); }
}
