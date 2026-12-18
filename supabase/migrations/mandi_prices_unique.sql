-- Ensure state/grade columns and unique constraint on (market, commodity, variety, arrival_date)
-- exist on public.mandi_prices so daily AGMARKNET upserts run cleanly without duplicates.

alter table public.mandi_prices
  add column if not exists state text not null default 'Karnataka';

alter table public.mandi_prices
  add column if not exists grade text not null default 'FAQ';

do $$
begin
  if not exists (
    select 1
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'mandi_prices'
      and c.contype = 'u'
      and (
        select array_agg(a.attname::text order by u.ord)
        from unnest(c.conkey) with ordinality as u(attnum, ord)
        join pg_attribute a on a.attrelid = t.oid and a.attnum = u.attnum
      ) = array['market', 'commodity', 'variety', 'arrival_date']
  ) then
    alter table public.mandi_prices
      add constraint mandi_prices_market_commodity_variety_date_key
      unique (market, commodity, variety, arrival_date);
  end if;
end $$;
