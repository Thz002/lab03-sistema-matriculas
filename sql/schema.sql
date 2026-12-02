-- =====================================================================
--  Sistema de Matrículas - Lab03 DIW
--  Rodar no Supabase: Dashboard > SQL Editor > New query > colar > Run
--  O script pode ser executado mais de uma vez (recria tudo do zero).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Limpeza (permite rodar o script novamente)
-- ---------------------------------------------------------------------
drop trigger if exists on_auth_user_created on auth.users;
drop table if exists public.cobrancas          cascade;
drop table if exists public.matriculas         cascade;
drop table if exists public.disciplinas        cascade;
drop table if exists public.periodos_matricula cascade;
drop table if exists public.perfis             cascade;
drop table if exists public.cursos             cascade;
drop function if exists public.handle_new_user()               cascade;
drop function if exists public.tipo_usuario_atual()            cascade;
drop function if exists public.is_secretaria()                 cascade;
drop function if exists public.validar_matricula()             cascade;
drop function if exists public.validar_cancelamento()          cascade;
drop function if exists public.apos_matricula()                cascade;
drop function if exists public.recalcular_cobranca(uuid, bigint) cascade;
drop function if exists public.encerrar_periodo(bigint)        cascade;

-- ---------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------
create table public.cursos (
  id        bigint generated always as identity primary key,
  nome      text    not null unique,
  creditos  integer not null check (creditos > 0)
);

-- Um perfil para cada usuário do Supabase Auth (aluno, professor ou secretaria)
create table public.perfis (
  id        uuid primary key references auth.users (id) on delete cascade,
  nome      text not null,
  email     text not null,
  tipo      text not null default 'aluno'
            check (tipo in ('aluno', 'professor', 'secretaria')),
  curso_id  bigint references public.cursos (id) on delete set null,
  criado_em timestamptz not null default now()
);

-- Período de matrículas = currículo de um semestre
create table public.periodos_matricula (
  id          bigint generated always as identity primary key,
  semestre    text not null unique,          -- ex.: '2027/1'
  data_inicio date not null,
  data_fim    date not null,
  encerrado   boolean not null default false,
  check (data_fim >= data_inicio)
);

create table public.disciplinas (
  id              bigint generated always as identity primary key,
  codigo          text    not null,
  nome            text    not null,
  curso_id        bigint  not null references public.cursos (id) on delete cascade,
  periodo_id      bigint  not null references public.periodos_matricula (id) on delete cascade,
  professor_id    uuid    references public.perfis (id) on delete set null,
  creditos        integer not null default 4 check (creditos > 0),
  valor           numeric(10, 2) not null default 0 check (valor >= 0),
  max_alunos      integer not null default 60,
  min_alunos      integer not null default 3,
  total_inscritos integer not null default 0,   -- mantido pelo trigger
  status          text    not null default 'aberta'
                  check (status in ('aberta', 'ativa', 'cancelada')),
  unique (codigo, periodo_id)
);

create table public.matriculas (
  id            bigint generated always as identity primary key,
  aluno_id      uuid   not null references public.perfis (id) on delete cascade,
  disciplina_id bigint not null references public.disciplinas (id) on delete cascade,
  tipo          text   not null check (tipo in ('obrigatoria', 'optativa')),
  criado_em     timestamptz not null default now(),
  unique (aluno_id, disciplina_id)
);

-- "Sistema de cobranças": uma cobrança por aluno por semestre
create table public.cobrancas (
  id            bigint generated always as identity primary key,
  aluno_id      uuid   not null references public.perfis (id) on delete cascade,
  periodo_id    bigint not null references public.periodos_matricula (id) on delete cascade,
  valor_total   numeric(10, 2) not null default 0,
  status        text not null default 'pendente' check (status in ('pendente', 'paga')),
  atualizado_em timestamptz not null default now(),
  unique (aluno_id, periodo_id)
);

-- ---------------------------------------------------------------------
-- 2. Funções auxiliares
-- ---------------------------------------------------------------------
create function public.tipo_usuario_atual()
returns text language sql stable security definer set search_path = public as $$
  select tipo from public.perfis where id = auth.uid();
$$;

create function public.is_secretaria()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.tipo_usuario_atual() = 'secretaria', false);
$$;

-- Cria o perfil automaticamente quando alguém se cadastra no Supabase Auth.
-- Todo cadastro entra como 'aluno' (por segurança, ninguém escolhe o próprio tipo);
-- a secretaria promove professores pela tela, e a 1ª secretaria é definida via SQL.
create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfis (id, nome, email, tipo)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nome', ''), split_part(new.email, '@', 1)),
    new.email,
    'aluno'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 3. Regras de negócio da matrícula
-- ---------------------------------------------------------------------

-- Recalcula a cobrança do aluno no semestre (ignora disciplinas canceladas)
create function public.recalcular_cobranca(p_aluno uuid, p_periodo bigint)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_total numeric(10, 2);
  v_qtd   integer;
begin
  if not exists (select 1 from public.perfis where id = p_aluno) then
    return; -- aluno sendo removido
  end if;

  select coalesce(sum(d.valor), 0), count(*)
    into v_total, v_qtd
    from public.matriculas m
    join public.disciplinas d on d.id = m.disciplina_id
   where m.aluno_id = p_aluno
     and d.periodo_id = p_periodo
     and d.status <> 'cancelada';

  if v_qtd = 0 then
    delete from public.cobrancas where aluno_id = p_aluno and periodo_id = p_periodo;
  else
    insert into public.cobrancas (aluno_id, periodo_id, valor_total)
    values (p_aluno, p_periodo, v_total)
    on conflict (aluno_id, periodo_id)
    do update set valor_total = excluded.valor_total, atualizado_em = now();
  end if;
end;
$$;

-- Antes de matricular: período aberto, vagas, limite 4 obrigatórias + 2 optativas
create function public.validar_matricula()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_disc    public.disciplinas%rowtype;
  v_periodo public.periodos_matricula%rowtype;
  v_qtd     integer;
begin
  if (select tipo from public.perfis where id = new.aluno_id) is distinct from 'aluno' then
    raise exception 'Apenas alunos podem se matricular.';
  end if;

  -- trava a linha da disciplina para evitar passar de 60 em matrículas simultâneas
  select * into v_disc from public.disciplinas where id = new.disciplina_id for update;
  select * into v_periodo from public.periodos_matricula where id = v_disc.periodo_id;

  if v_periodo.encerrado or current_date not between v_periodo.data_inicio and v_periodo.data_fim then
    raise exception 'O período de matrículas de % não está aberto.', v_periodo.semestre;
  end if;

  if v_disc.status <> 'aberta' then
    raise exception 'A disciplina % não está aberta para matrícula.', v_disc.nome;
  end if;

  if v_disc.total_inscritos >= v_disc.max_alunos then
    raise exception 'A disciplina % atingiu o limite de % alunos. Inscrições encerradas.',
      v_disc.nome, v_disc.max_alunos;
  end if;

  select count(*) into v_qtd
    from public.matriculas m
    join public.disciplinas d on d.id = m.disciplina_id
   where m.aluno_id = new.aluno_id
     and d.periodo_id = v_disc.periodo_id
     and m.tipo = new.tipo;

  if new.tipo = 'obrigatoria' and v_qtd >= 4 then
    raise exception 'Limite atingido: no máximo 4 disciplinas obrigatórias (1ª opção) por semestre.';
  elsif new.tipo = 'optativa' and v_qtd >= 2 then
    raise exception 'Limite atingido: no máximo 2 disciplinas optativas por semestre.';
  end if;

  return new;
end;
$$;

-- Antes de cancelar: só durante o período aberto
create function public.validar_cancelamento()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_periodo public.periodos_matricula%rowtype;
begin
  select p.* into v_periodo
    from public.periodos_matricula p
    join public.disciplinas d on d.periodo_id = p.id
   where d.id = old.disciplina_id;

  if not found then
    return old; -- disciplina sendo apagada em cascata
  end if;

  if (v_periodo.encerrado or current_date not between v_periodo.data_inicio and v_periodo.data_fim)
     and not public.is_secretaria() then
    raise exception 'Cancelamento fora do período de matrículas de %.', v_periodo.semestre;
  end if;

  return old;
end;
$$;

-- Depois de matricular/cancelar: atualiza contador e notifica o sistema de cobranças
create function public.apos_matricula()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_aluno      uuid;
  v_disciplina bigint;
  v_periodo    bigint;
begin
  if tg_op = 'INSERT' then
    v_aluno := new.aluno_id; v_disciplina := new.disciplina_id;
    update public.disciplinas set total_inscritos = total_inscritos + 1 where id = v_disciplina;
  else
    v_aluno := old.aluno_id; v_disciplina := old.disciplina_id;
    update public.disciplinas set total_inscritos = greatest(total_inscritos - 1, 0) where id = v_disciplina;
  end if;

  select periodo_id into v_periodo from public.disciplinas where id = v_disciplina;
  if v_periodo is not null then
    perform public.recalcular_cobranca(v_aluno, v_periodo);
  end if;

  return null;
end;
$$;

create trigger trg_validar_matricula
  before insert on public.matriculas
  for each row execute function public.validar_matricula();

create trigger trg_validar_cancelamento
  before delete on public.matriculas
  for each row execute function public.validar_cancelamento();

create trigger trg_apos_matricula
  after insert or delete on public.matriculas
  for each row execute function public.apos_matricula();

-- Encerrar o período: disciplina com >= 3 alunos fica ATIVA, senão CANCELADA.
-- Chamado pela secretaria via supabase.rpc('encerrar_periodo', { p_periodo: id })
create function public.encerrar_periodo(p_periodo bigint)
returns table (disciplina_nome text, qtd_inscritos integer, situacao text)
language plpgsql security definer set search_path = public as $$
declare
  r record;
begin
  if not public.is_secretaria() then
    raise exception 'Apenas a secretaria pode encerrar o período de matrículas.';
  end if;

  update public.periodos_matricula set encerrado = true where id = p_periodo;

  update public.disciplinas d
     set status = case when d.total_inscritos >= d.min_alunos then 'ativa' else 'cancelada' end
   where d.periodo_id = p_periodo;

  -- disciplinas canceladas saem da cobrança dos alunos
  for r in
    select distinct m.aluno_id
      from public.matriculas m
      join public.disciplinas d on d.id = m.disciplina_id
     where d.periodo_id = p_periodo
  loop
    perform public.recalcular_cobranca(r.aluno_id, p_periodo);
  end loop;

  return query
    select d.nome, d.total_inscritos, d.status
      from public.disciplinas d
     where d.periodo_id = p_periodo
     order by d.nome;
end;
$$;

-- ---------------------------------------------------------------------
-- 4. Segurança (Row Level Security)
-- ---------------------------------------------------------------------
alter table public.cursos             enable row level security;
alter table public.perfis             enable row level security;
alter table public.periodos_matricula enable row level security;
alter table public.disciplinas        enable row level security;
alter table public.matriculas         enable row level security;
alter table public.cobrancas          enable row level security;

-- Leitura geral para usuários logados; escrita só da secretaria
create policy "cursos_select" on public.cursos for select to authenticated using (true);
create policy "cursos_write"  on public.cursos for all    to authenticated
  using (public.is_secretaria()) with check (public.is_secretaria());

create policy "periodos_select" on public.periodos_matricula for select to authenticated using (true);
create policy "periodos_write"  on public.periodos_matricula for all    to authenticated
  using (public.is_secretaria()) with check (public.is_secretaria());

create policy "disciplinas_select" on public.disciplinas for select to authenticated using (true);
create policy "disciplinas_write"  on public.disciplinas for all    to authenticated
  using (public.is_secretaria()) with check (public.is_secretaria());

-- Perfis: todos logados veem nomes; só a secretaria altera tipo/curso
create policy "perfis_select" on public.perfis for select to authenticated using (true);
create policy "perfis_update_secretaria" on public.perfis for update to authenticated
  using (public.is_secretaria()) with check (public.is_secretaria());
create policy "perfis_delete_secretaria" on public.perfis for delete to authenticated
  using (public.is_secretaria());

-- Matrículas: aluno vê/cria/cancela as próprias; professor vê as das suas disciplinas
create policy "matriculas_select" on public.matriculas for select to authenticated using (
  aluno_id = auth.uid()
  or public.is_secretaria()
  or exists (select 1 from public.disciplinas d
              where d.id = disciplina_id and d.professor_id = auth.uid())
);
create policy "matriculas_insert" on public.matriculas for insert to authenticated
  with check (aluno_id = auth.uid());
create policy "matriculas_delete" on public.matriculas for delete to authenticated
  using (aluno_id = auth.uid() or public.is_secretaria());

-- Cobranças: aluno vê as próprias, secretaria vê/edita todas (criação só via trigger)
create policy "cobrancas_select" on public.cobrancas for select to authenticated
  using (aluno_id = auth.uid() or public.is_secretaria());
create policy "cobrancas_update" on public.cobrancas for update to authenticated
  using (public.is_secretaria()) with check (public.is_secretaria());

-- Permissões explícitas: projetos novos do Supabase não dão GRANT automático
-- nas tabelas criadas por SQL. Visitante sem login (anon) não acessa nada;
-- o usuário logado (authenticated) acessa, filtrado pelas políticas acima.
revoke all on all tables in schema public from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.encerrar_periodo(bigint) to authenticated;
revoke execute on function public.recalcular_cobranca(uuid, bigint) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 5. Dados de exemplo
-- ---------------------------------------------------------------------
insert into public.cursos (nome, creditos) values
  ('Engenharia de Software', 240),
  ('Ciência da Computação', 260);

-- período aberto de hoje até daqui 30 dias, para dar para testar
insert into public.periodos_matricula (semestre, data_inicio, data_fim) values
  ('2027/1', current_date, current_date + 30);

insert into public.disciplinas (codigo, nome, curso_id, periodo_id, creditos, valor)
select v.codigo, v.nome, c.id, p.id, v.creditos, v.valor
  from (values
    ('ES101', 'Algoritmos e Estruturas de Dados', 4, 850.00),
    ('ES102', 'Desenvolvimento de Interfaces Web', 4, 850.00),
    ('ES103', 'Banco de Dados',                   4, 850.00),
    ('ES104', 'Engenharia de Requisitos',         4, 780.00),
    ('ES105', 'Laboratório de Desenvolvimento',   4, 780.00),
    ('ES106', 'Cálculo II',                       4, 720.00),
    ('ES201', 'Computação em Nuvem (optativa)',   2, 450.00),
    ('ES202', 'Libras (optativa)',                2, 350.00)
  ) as v(codigo, nome, creditos, valor)
  cross join (select id from public.cursos where nome = 'Engenharia de Software') c
  cross join (select id from public.periodos_matricula where semestre = '2027/1') p;

-- ---------------------------------------------------------------------
-- 6. Depois de criar os usuários (Authentication > Users > Add user),
--    defina quem é secretaria/professor e ligue professores às disciplinas:
-- ---------------------------------------------------------------------
-- update public.perfis set tipo = 'secretaria' where email = 'secretaria@puc.br';
-- update public.perfis set tipo = 'professor', nome = 'João Paulo' where email = 'professor@puc.br';
-- update public.disciplinas set professor_id = (select id from public.perfis where email = 'professor@puc.br');
-- update public.perfis set curso_id = 1 where tipo = 'aluno';
