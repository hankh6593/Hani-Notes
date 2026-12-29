-- Phần Neon mà bản web gọi qua Data API. Bảng items, parts và owners không mở ra ngoài: web chỉ gọi được các hàm trong schema api,
-- và mỗi hàm đều kiểm tài khoản Firebase đã được cho phép (nút Cho phép nằm trong bản artifact).
create schema if not exists api;
create schema if not exists rieng;
create table if not exists rieng.owners(uid text primary key,code text not null,c timestamptz not null default now(),ok timestamptz,joined timestamptz);
alter table rieng.owners enable row level security;
alter table public.items enable row level security;
alter table public.parts enable row level security;
revoke all on all tables in schema public from public,anonymous,authenticated;
revoke all on schema rieng from public,anonymous,authenticated;
-- Lần gọi đầu của một kết nối mới, auth.jwt() có khi còn trống, nên đọc thêm phần Data API đặt sẵn sau khi đã kiểm chữ ký
create or replace function rieng.who() returns text language plpgsql volatile security definer set search_path='' as $$
declare j jsonb:=coalesce(auth.jwt(),nullif(current_setting('request.jwt.claims',true),'')::jsonb);
begin if j->>'iss'='https://securetoken.google.com/hani-8b933' and j->>'aud'='hani-8b933' and length(j->>'sub')>0 then return j->>'sub'; end if; return null; end $$;
create or replace function rieng.need() returns void language plpgsql volatile security definer set search_path='' as $$
begin if not exists(select 1 from rieng.owners where uid=rieng.who() and ok is not null) then raise exception 'chua duoc phep' using errcode='42501'; end if; end $$;
create or replace function api.hello() returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare me text:=rieng.who(); r rieng.owners;
begin
  if me is null then raise exception 'chua dang nhap' using errcode='42501'; end if;
  select * into r from rieng.owners where uid=me;
  if not found then
    if (select count(*) from rieng.owners where ok is null)>=5 then raise exception 'nhieu qua' using errcode='42501'; end if;
    insert into rieng.owners(uid,code) values(me,lpad((floor(random()*1000000))::int::text,6,'0')) on conflict(uid) do nothing;
    select * into r from rieng.owners where uid=me;
  end if;
  return jsonb_build_object('ok',r.ok is not null,'code',case when r.ok is null then r.code end,'joined',r.joined is not null);
end $$;
create or replace function api.joined() returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin perform rieng.need(); update rieng.owners set joined=coalesce(joined,now()) where uid=rieng.who(); return 'true'; end $$;
create or replace function api.ask(since double precision) returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin perform rieng.need(); return (select coalesce(jsonb_agg(q),'[]') from (select key,u,by,s,z,coalesce(length(d::text),0) n from public.items where s>since order by s limit 5000) q); end $$;
create or replace function api.take(keys text[]) returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin perform rieng.need(); return (select coalesce(jsonb_agg(q),'[]') from (select key,u,d from public.items where key=any(keys)) q); end $$;
create or replace function api.put(rows jsonb) returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare o jsonb;
begin perform rieng.need();
  with w as (insert into public.items(key,u,by,b,s,z,d) select r.key,r.u,r.by,r.b,(extract(epoch from clock_timestamp())*1000)::bigint,r.z,r.d from jsonb_to_recordset(rows) as r(key text,u double precision,by text,b double precision,z int,d jsonb)
    on conflict(key) do update set u=excluded.u,by=excluded.by,b=excluded.b,s=excluded.s,z=excluded.z,d=excluded.d where items.u is not distinct from excluded.b or items.by=excluded.by or items.u=excluded.u returning items.key)
  select coalesce(jsonb_agg(w),'[]') into o from w; return o; end $$;
create or replace function api.part_put(k text,n int,v text) returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin perform rieng.need(); insert into public.parts(key,i,d) values(k,n,v) on conflict(key,i) do update set d=excluded.d; return '[]'; end $$;
create or replace function api.part_get(k text,n int) returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin perform rieng.need(); return (select coalesce(jsonb_agg(q),'[]') from (select d from public.parts where key=k and i=n) q); end $$;
create or replace function api.part_del(k text) returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin perform rieng.need(); delete from public.parts where key=k; return '[]'; end $$;
create or replace function api.part_old(k text) returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin perform rieng.need(); delete from public.parts where starts_with(key,split_part(k,'~',1)||'~') and key<>k; return '[]'; end $$;
revoke all on all functions in schema api,rieng from public,anonymous,authenticated;
grant usage on schema api to anonymous;
grant execute on all functions in schema api to anonymous;
