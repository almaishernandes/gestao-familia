-- Migração: login único por família. Só o responsável (criado junto com a
-- família pelo admin) tem conta de autenticação de verdade. Os demais
-- membros são perfis sem login próprio, cadastrados pela própria família.

-- 1) Permite perfis sem usuário de autenticação correspondente.
alter table public.profiles drop constraint if exists profiles_id_fkey;

-- 2) RPC pra família cadastrar um membro (perfil) sem criar login.
create or replace function public.add_family_member_profile(
  p_family_id uuid,
  p_full_name text,
  p_relationship text default null,
  p_can_view_finances boolean default true
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile_id uuid;
begin
  if not exists (select 1 from public.my_family_ids() fid where fid = p_family_id) then
    raise exception 'Você não pertence a essa família.';
  end if;

  v_profile_id := gen_random_uuid();

  insert into public.profiles (id, full_name)
  values (v_profile_id, p_full_name);

  insert into public.family_members (family_id, profile_id, role, relationship, can_view_finances)
  values (p_family_id, v_profile_id, 'dependent', p_relationship, p_can_view_finances);

  return v_profile_id;
end;
$$;

grant execute on function public.add_family_member_profile(uuid, text, text, boolean) to authenticated;

-- 3) Família pode remover um membro sem login (não mexe no responsável).
create or replace function public.remove_family_member_profile(p_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_family_id uuid;
  v_role public.family_role;
begin
  select family_id, role into v_family_id, v_role
  from public.family_members
  where profile_id = p_profile_id;

  if v_family_id is null or not exists (select 1 from public.my_family_ids() fid where fid = v_family_id) then
    raise exception 'Você não pertence a essa família.';
  end if;

  if v_role = 'owner' then
    raise exception 'Não é possível remover o responsável pela família.';
  end if;

  delete from public.family_members where profile_id = p_profile_id;
  delete from public.profiles where id = p_profile_id and not exists (select 1 from auth.users where id = p_profile_id);
end;
$$;

grant execute on function public.remove_family_member_profile(uuid) to authenticated;
