# Sistema de Matrículas

> [!NOTE]
> Sistema web para a secretaria de uma universidade montar o currículo de cada semestre, para os alunos se matricularem nas disciplinas e para os professores consultarem suas turmas. As regras de vagas e de cobrança são aplicadas automaticamente.

<table>
  <tr>
    <td width="800px">
      <div align="justify">
        Projeto do <b>Laboratório 03</b> da disciplina <b>Desenvolvimento de Interfaces Web (DIW)</b>, do curso de Engenharia de Software da PUC Minas. O sistema substitui o processo manual de matrícula: a <i>secretaria</i> cadastra cursos, disciplinas e períodos; o <i>aluno</i> escolhe até 4 disciplinas obrigatórias e 2 optativas dentro do período de matrículas; o <i>professor</i> consulta os alunos de cada turma; e o <i>sistema de cobranças</i> é notificado a cada matrícula. Front-end em <b>HTML5, CSS3, JavaScript e Bootstrap 5</b>, com <b>Supabase</b> (PostgreSQL + Auth) como banco de dados e autenticação.
      </div>
    </td>
    <td>
      <div>
        <img src="https://joaopauloaramuni.github.io/image/cc-puc.jpg" alt="Logo do Projeto" width="120px"/>
      </div>
    </td>
  </tr>
</table>

---

## Status do Projeto

![Versão](https://img.shields.io/badge/Versão-v1.0.0-blue?style=for-the-badge)
![HTML5](https://img.shields.io/badge/HTML5-007ec6?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-007ec6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-007ec6?style=for-the-badge&logo=javascript&logoColor=white)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3.3-007ec6?style=for-the-badge&logo=bootstrap&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-supabase--js_2.49-007ec6?style=for-the-badge&logo=supabase&logoColor=white)

---

## Índice
- [Sobre o Projeto](#sobre-o-projeto)
- [Histórias de Usuário](#histórias-de-usuário)
- [Funcionalidades Principais](#funcionalidades-principais)
- [Tecnologias Utilizadas](#tecnologias-utilizadas)
- [Arquitetura](#arquitetura)
- [Modelagem (UML)](#modelagem-uml)
- [Instalação e Execução](#instalação-e-execução)
- [Estrutura de Pastas](#estrutura-de-pastas)
- [Demonstração](#demonstração)
- [Testes](#testes)
- [Documentações utilizadas](#documentações-utilizadas)
- [Autores](#autores)
- [Licença](#licença)

---

## Sobre o Projeto

Uma universidade quer informatizar o seu sistema de matrículas. A **secretaria** gera o currículo de cada semestre e mantém as informações de disciplinas, professores e alunos. Cada **curso** tem um nome e um número de créditos, e é formado por várias **disciplinas**.

Regras de negócio atendidas:

| # | Regra | Onde é garantida |
|---|-------|------------------|
| RN01 | O aluno se matricula em até **4 disciplinas obrigatórias** (1ª opção) e **2 optativas** por semestre | `Matricula.verificarLimites()` + trigger `validar_matricula` |
| RN02 | Matrícula e cancelamento **só durante o período de matrículas** | `PeriodoMatricula.estaAberto()` + triggers |
| RN03 | Cada disciplina aceita no **máximo 60 alunos**; ao atingir esse número, as inscrições são encerradas | `Disciplina.temVaga()` + trigger (com lock de linha) |
| RN04 | No fim do período, disciplina com **3 ou mais alunos fica ativa**; com menos, é **cancelada** | `Disciplina.avaliarAtivacao()` + função `encerrar_periodo` |
| RN05 | Depois de cada matrícula ou cancelamento, o **sistema de cobranças é notificado** | trigger `apos_matricula` → `recalcular_cobranca` |
| RN06 | O professor vê os alunos matriculados **nas disciplinas dele** | `Professor.listarAlunosMatriculados()` + RLS |
| RN07 | Todos os usuários fazem **login com senha** | Supabase Auth |

---

## Histórias de Usuário

### Aluno
- **US01**: Como **aluno**, quero **ver as disciplinas ofertadas no semestre com as vagas restantes**, para escolher em quais me matricular.
- **US02**: Como **aluno**, quero **me matricular em até 4 disciplinas obrigatórias**, para garantir a minha grade principal.
- **US03**: Como **aluno**, quero **me matricular em até 2 disciplinas optativas**, para ter alternativas caso alguma disciplina seja cancelada.
- **US04**: Como **aluno**, quero **cancelar uma matrícula durante o período de matrículas**, para corrigir a minha escolha.
- **US05**: Como **aluno**, quero **ver o valor da cobrança do semestre**, para saber quanto vou pagar.

### Professor
- **US06**: Como **professor**, quero **ver a lista das minhas disciplinas**, para acompanhar as turmas do semestre.
- **US07**: Como **professor**, quero **ver os alunos matriculados em cada disciplina**, para me preparar para as aulas.

### Secretaria
- **US08**: Como **secretaria**, quero **cadastrar cursos com nome e número de créditos**, para organizar a oferta da universidade.
- **US09**: Como **secretaria**, quero **abrir um período de matrículas com data de início e fim**, para definir quando os alunos podem se matricular.
- **US10**: Como **secretaria**, quero **montar o currículo do semestre (disciplinas, professor, créditos e valor)**, para os alunos poderem se matricular.
- **US11**: Como **secretaria**, quero **definir se cada usuário é aluno, professor ou secretaria**, para controlar o acesso ao sistema.
- **US12**: Como **secretaria**, quero **encerrar o período de matrículas**, para que as disciplinas com 3 ou mais alunos fiquem ativas e as demais sejam canceladas automaticamente.
- **US13**: Como **secretaria**, quero **consultar as cobranças do semestre e registrar pagamentos**, para acompanhar o financeiro.

### Todos os usuários
- **US14**: Como **usuário**, quero **entrar no sistema com e-mail e senha**, para acessar as funções do meu perfil com segurança.

### Sistema de Cobranças
- **US15**: Como **sistema de cobranças**, quero **ser notificado quando um aluno se matricula ou cancela uma matrícula**, para cobrar o valor correto das disciplinas do semestre.

---

## Funcionalidades Principais

-  **Autenticação:** login com e-mail e senha, cadastro em 2 etapas (dados pessoais e acesso, com regras de senha) e recuperação de senha pelo Supabase Auth; cada tipo de usuário é levado à sua página.
-  **Painel do aluno:** disciplinas ofertadas com barra de vagas, matrícula como obrigatória ou optativa, cancelamento e resumo da cobrança.
-  **Painel do professor:** lista das disciplinas e tabela com os alunos matriculados.
-  **Painel da secretaria:** cadastro de cursos, períodos e disciplinas; atribuição de professores; gestão de usuários; encerramento do período; cobranças.
-  **Sistema de cobranças:** valor do semestre recalculado automaticamente a cada matrícula, cancelamento ou cancelamento de disciplina.
-  **Segurança no banco:** Row Level Security; as regras de negócio são validadas também no servidor, por triggers.

---

## Tecnologias Utilizadas

### Front-end
* **Estrutura e lógica:** HTML5, CSS3 e JavaScript (ES Modules, sem build)
* **Interface:** Bootstrap 5.3.3 + Bootstrap Icons 1.11.3 (CDN jsDelivr)

### Back-end (BaaS)
* **Banco de Dados:** Supabase PostgreSQL (tabelas, triggers PL/pgSQL, função RPC, RLS)
* **Autenticação:** Supabase Auth (e-mail e senha)
* **Cliente:** supabase-js 2.49.4

---

## Arquitetura

Front-end estático organizado em camadas. Não há servidor próprio: o navegador fala direto com o Supabase pelo `supabase-js`, e a segurança fica no banco (RLS + triggers).

| Camada | Pasta | Responsabilidade |
|--------|-------|------------------|
| Visão | `*.html`, `css/` | Páginas Bootstrap de cada perfil |
| Controladores de página | `js/pages/` | Eventos da tela e renderização das tabelas |
| Modelo de domínio | `js/models/` | Classes do diagrama de classes, com atributos e regras de negócio |
| Serviços | `js/services/` | Acesso ao Supabase (consultas, inserções, RPC, Auth) |
| Banco | `sql/schema.sql` | Tabelas, triggers, RLS e dados de exemplo |

**Decisões importantes**
- As regras de negócio são verificadas **duas vezes**: no modelo JS (resposta rápida na interface) e em **triggers no banco** (a garantia real, porque o front-end pode ser burlado).
- O limite de 60 alunos usa `SELECT ... FOR UPDATE` na disciplina, para que duas matrículas simultâneas não passem do limite.
- O "sistema de cobranças" é a tabela `cobrancas`, atualizada pelo trigger `apos_matricula` sempre que uma matrícula muda.
- `Aluno`, `Professor` e `Secretaria` herdam de `Usuario`; o `AuthService` cria a classe certa conforme o `tipo` do perfil.

<p align="center"><img src="docs/diagrama-arquitetura.png" alt="Diagrama de Arquitetura" width="900"></p>

---

## Modelagem (UML)

### Diagrama de Casos de Uso
<p align="center"><img src="docs/diagrama-casos-de-uso.png" alt="Diagrama de Casos de Uso" width="900"></p>

### Diagrama de Classes
<p align="center"><img src="docs/diagrama-classes.png" alt="Diagrama de Classes" width="900"></p>

> Os diagramas são gerados pelo script [`docs/gerar_diagramas.py`](docs/gerar_diagramas.py) (`python docs/gerar_diagramas.py`, requer `matplotlib`). Quando o modelo mudar, altere o script, gere de novo e faça commit: o histórico do Git guarda as versões dos modelos.

---

## Instalação e Execução

### Pré-requisitos
- [Node.js](https://nodejs.org) 18 ou superior
- Um projeto no [Supabase](https://supabase.com)

### 1. Banco de dados (Supabase)
1. No painel do Supabase, abra **SQL Editor > New query**.
2. Cole o conteúdo de [`sql/schema.sql`](sql/schema.sql) e clique em **Run**.
   >  O script **apaga e recria** as tabelas do sistema. Rode só em um banco de desenvolvimento.
3. Abra o sistema e crie sua conta pela tela de cadastro. **A primeira conta criada vira secretaria automaticamente**; as próximas entram como aluno.
4. Se o projeto exigir confirmação de e-mail, clique no link recebido ou confirme a conta pelo SQL Editor:
   ```sql
   update auth.users set email_confirmed_at = now() where email_confirmed_at is null;
   ```
5. Pela aba **Usuários** da secretaria, transforme em professor quem for lecionar e atribua os professores às disciplinas.

### 2. Configuração
A URL do projeto e a **chave publicável** ficam em [`js/supabaseClient.js`](js/supabaseClient.js). A chave publicável pode aparecer no front-end; quem protege os dados são as políticas RLS. **Nunca** coloque a chave secreta (`sb_secret_...`) no código.

### 3. Executar
```bash
npm install
npm start
```
Acesse **http://localhost:3000**. O `npm start` sobe um servidor estático simples ([`server.mjs`](server.mjs), sem dependências). A porta 3000 é a *Site URL* padrão do Supabase, então os links de confirmação e de recuperação de senha voltam para o sistema. Para usar outra porta: `PORT=5500 npm start`.

### Configuração do Supabase Auth
- Em **Authentication > URL Configuration**, coloque em *Site URL* o endereço onde o sistema roda (ex.: `http://localhost:3000` ou a URL do GitHub Pages). É para lá que apontam os links de confirmação de e-mail e de recuperação de senha.
- A primeira conta cadastrada vira **secretaria**; as demais entram como **aluno**, e a secretaria transforma em professor quem for lecionar, pela aba **Usuários**.

---

## Estrutura de Pastas

```
.
├── README.md
├── package.json               # npm start
├── server.mjs                 # servidor estático local
├── index.html                 # login e cadastro
├── aluno.html                 # painel do aluno
├── professor.html             # painel do professor
├── secretaria.html            # painel da secretaria
├── assets/img/                # logo, favicon e foto do campus
├── css/
│   ├── style.css              # identidade visual + páginas internas
│   └── login.css              # telas de login/cadastro
├── docs/                      # diagramas UML (PNG) + script gerador
│   ├── diagrama-arquitetura.png
│   ├── diagrama-casos-de-uso.png
│   ├── diagrama-classes.png
│   └── gerar_diagramas.py
├── js/
│   ├── supabaseClient.js      # conexão única com o Supabase
│   ├── models/                # classes do diagrama de classes
│   │   ├── Usuario.js  Aluno.js  Professor.js  Secretaria.js
│   │   └── Curso.js  Disciplina.js  PeriodoMatricula.js  Matricula.js  Cobranca.js
│   ├── services/              # acesso a dados
│   │   ├── AuthService.js  UsuarioService.js  CursoService.js  PeriodoService.js
│   │   ├── DisciplinaService.js  MatriculaService.js  SistemaCobrancas.js
│   │   └── util.js
│   └── pages/                 # lógica de cada página
│   └── login.js  aluno.js  professor.js  secretaria.js  ui.js
└── sql/
    └── schema.sql             # tabelas, triggers, RLS e seed
```

---

## Demonstração

| Login | Cadastro |
| :---: | :---: |
| <img src="docs/prints/login.png" width="420"> | <img src="docs/prints/cadastro.png" width="420"> |
| **Aluno** | **Professor** |
| <img src="docs/prints/aluno.png" width="420"> | <img src="docs/prints/professor.png" width="420"> |
| **Secretaria** | **Encerramento do período** |
| <img src="docs/prints/secretaria.png" width="420"> | <img src="docs/prints/encerramento.png" width="420"> |

---

## Testes

Roteiro de testes manuais das regras de negócio:

| Cenário | Resultado esperado |
|---------|--------------------|
| Aluno tenta a 5ª obrigatória | Mensagem "Limite atingido: no máximo 4 disciplinas obrigatórias" |
| Aluno tenta a 3ª optativa | Mensagem "Limite atingido: no máximo 2 disciplinas optativas" |
| Disciplina com 60 inscritos | Aparece "Lotada"; o banco recusa novas inscrições |
| Matrícula fora do período | Botões desabilitados; o banco recusa |
| Secretaria encerra o período | Disciplinas com 3 ou mais alunos → `ativa`; menos de 3 → `cancelada`; cobranças recalculadas |
| Aluno se matricula ou cancela | Valor da cobrança atualizado na hora |
| Professor abre uma disciplina | Vê só os alunos das disciplinas dele |
| Cadastro com senha sem número/maiúscula | Botão "Criar conta" fica desabilitado |
| Usuário logado abre `index.html` | É redirecionado para a página do seu perfil |

---

## Documentações utilizadas

*  [Bootstrap 5 – Documentação](https://getbootstrap.com/docs/5.3/)
*  [Supabase – Documentação](https://supabase.com/docs)
*  [Supabase – Biblioteca JavaScript (supabase-js)](https://supabase.com/docs/reference/javascript)
*  [Supabase Auth – Autenticação](https://supabase.com/docs/guides/auth)
*  [Supabase – Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
*  [Projetos de exemplo (repositório da disciplina)](https://github.com/joaopauloaramuni/desenvolvimento-de-interfaces-web)

---

## Autores

| Nome | Disciplina | Curso |
|---------|---------------|----------|
| Thiago Duarte Machado | Desenvolvimento de Interfaces Web | Engenharia de Software – PUC Minas |

Professor: **Prof. Dr. João Paulo Carneiro Aramuni**

---

## Licença

Projeto acadêmico desenvolvido para fins educacionais.
