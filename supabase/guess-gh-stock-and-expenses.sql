lock table public.sales, public.stock_additions in share row exclusive mode;
update public.products p set stock=105+coalesce((select sum(quantity) from public.stock_additions where product_id=p.id),0)-coalesce((select sum(quantity) from public.sales where product_id=p.id),0) where sku='GGH-001';
create function public.sync_guess_gh_stock() returns trigger language plpgsql set search_path='' as $$
begin
 if TG_OP <> 'INSERT' then update public.products set stock=stock+old.quantity where id=old.product_id and sku='GGH-001'; end if;
 if TG_OP <> 'DELETE' then
 update public.products set stock=stock-new.quantity where id=new.product_id and sku='GGH-001';
 if exists(select 1 from public.products where id=new.product_id and sku='GGH-001' and stock<0) then raise exception 'Not enough Guess GH stock'; end if;
 end if;
 return null;
end $$;
create trigger guess_gh_stock after insert or delete or update of product_id,quantity on public.sales for each row execute function public.sync_guess_gh_stock();
create table public.guess_gh_expenses(id uuid primary key default gen_random_uuid(), expense_date date not null, description text not null check(length(trim(description)) between 1 and 160),amount numeric(12,2) not null check(amount>0));
alter table public.guess_gh_expenses enable row level security;
revoke all on public.guess_gh_expenses from anon,authenticated,public;
grant select,insert on public.guess_gh_expenses to anon,authenticated;
create policy expense_read on public.guess_gh_expenses for select to anon,authenticated using(true);
create policy expense_add on public.guess_gh_expenses for insert to anon,authenticated with check(true);