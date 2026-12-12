-- Test-only helpers (schema "t").
create schema t;
grant usage on schema t to public;

create function t.ok(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FAIL: %', msg; end if;
  raise notice 'PASS: %', msg;
end $$;

-- Runs a query as the CURRENT role and returns how many rows it gave back.
create function t.rows(q text) returns bigint language plpgsql as $$
declare n bigint;
begin execute 'select count(*) from (' || q || ') x' into n; return n; end $$;

-- Expects the statement to be REFUSED (any error). Optionally the message must contain "like_msg".
create function t.refused(q text, msg text, like_msg text default null) returns void language plpgsql as $$
declare m text;
begin
  begin
    execute q;
  exception when others then
    get stacked diagnostics m = message_text;
    if like_msg is not null and position(like_msg in m) = 0 then
      raise exception 'FAIL: % (refused, but with unexpected message: %)', msg, m;
    end if;
    raise notice 'PASS: % [%]', msg, left(m, 60);
    return;
  end;
  raise exception 'FAIL: % (statement was allowed!)', msg;
end $$;

grant execute on all functions in schema t to public;

-- Runs a data-changing statement as the CURRENT role; returns how many rows it changed.
create function t.affected(q text) returns bigint language plpgsql as $$
declare n bigint;
begin execute q; get diagnostics n = row_count; return n; end $$;
grant execute on function t.affected(text) to public;
