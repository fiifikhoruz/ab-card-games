create table public.say_something_expenses (like public.guess_gh_expenses including all);
alter table public.say_something_expenses enable row level security;
revoke all on public.say_something_expenses from public,anon,authenticated;
grant select,insert on public.say_something_expenses to authenticated;
create policy expense_read on public.say_something_expenses for select to authenticated using(lower(auth.jwt()->>'email')='abcardgames@gmail.com');
create policy expense_add on public.say_something_expenses for insert to authenticated with check(lower(auth.jwt()->>'email')='abcardgames@gmail.com');