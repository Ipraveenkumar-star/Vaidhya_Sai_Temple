-- =====================================================================
-- 0006_translation_workflow.sql — Phase 4: translation review rules
--
-- Every translated item keeps a review state PER LANGUAGE:
--     draft  ->  reviewed  ->  temple_approved
-- Rules (enforced here, so no website bug can break them):
--   1. Only a SUPER ADMIN can set a language to temple_approved.
--   2. Only a super admin can take approval away (other than by editing the text).
--   3. If someone EDITS the text of a language that was reviewed/approved,
--      that language automatically goes back to draft (it needs review again).
--      (A super admin may re-approve in the same save by choosing "approved" again.)
--   4. New items created by staff always start as draft in every language.
--   5. Our own server and the seed script (no logged-in person) are not restricted.
-- Editing one language never changes the review state of the others.
-- Run AFTER 0001–0005.
-- =====================================================================

create function public.enforce_translation_workflow() returns trigger
  language plpgsql set search_path = ''
  as $$
  declare
    v_new     jsonb := to_jsonb(new);
    v_old     jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else null end;
    v_status  jsonb := coalesce(v_new -> 'i18n_status', '{}'::jsonb);
    v_before  jsonb := coalesce(v_old -> 'i18n_status', '{}'::jsonb);
    v_super   boolean := (select auth.uid()) is null or public.has_role('super_admin');
    v_lang    text;
    v_col     text;
    v_changed boolean;
    v_ns      text;
    v_os      text;
  begin
    foreach v_lang in array array['ta', 'en', 'hi'] loop
      v_ns := coalesce(v_status ->> v_lang, 'draft');
      v_os := coalesce(v_before ->> v_lang, 'draft');
      v_changed := false;

      if tg_op = 'UPDATE' then
        foreach v_col in array tg_argv loop
          if (v_new -> v_col ->> v_lang) is distinct from (v_old -> v_col ->> v_lang) then
            v_changed := true;
          end if;
        end loop;
      end if;

      if tg_op = 'INSERT' then
        if not v_super then v_ns := 'draft'; end if;
      else
        if v_ns = 'temple_approved' and v_os <> 'temple_approved' and not v_super then
          raise exception 'only_super_admin_can_approve' using errcode = '42501';
        end if;
        if v_os = 'temple_approved' and v_ns <> 'temple_approved' and not v_changed and not v_super then
          raise exception 'only_super_admin_can_withdraw_approval' using errcode = '42501';
        end if;
        if v_changed and v_ns = v_os and v_ns <> 'draft' then
          v_ns := 'draft';                       -- edited text must be reviewed again
        end if;
      end if;

      v_status := jsonb_set(v_status, array[v_lang], to_jsonb(v_ns));
    end loop;

    new.i18n_status := v_status;
    return new;
  end $$;

-- Attach to every table that has translated text. The arguments are the translated columns.
create trigger temple_settings_i18n_workflow    before insert or update on public.temple_settings
  for each row execute function public.enforce_translation_workflow('name', 'tagline', 'address_line');
create trigger pages_i18n_workflow              before insert or update on public.pages
  for each row execute function public.enforce_translation_workflow('title', 'body');
create trigger announcements_i18n_workflow      before insert or update on public.announcements
  for each row execute function public.enforce_translation_workflow('title', 'body');
create trigger daily_poojas_i18n_workflow       before insert or update on public.daily_poojas
  for each row execute function public.enforce_translation_workflow('title');
create trigger pooja_types_i18n_workflow        before insert or update on public.pooja_types
  for each row execute function public.enforce_translation_workflow('name', 'description');
create trigger events_i18n_workflow             before insert or update on public.events
  for each row execute function public.enforce_translation_workflow('title', 'summary', 'body');
create trigger donation_categories_i18n_workflow before insert or update on public.donation_categories
  for each row execute function public.enforce_translation_workflow('name', 'description');

-- Trigger functions run as the caller; the caller needs EXECUTE only to create the trigger,
-- but keep the lock-down rule: nobody but our server may call it directly.
revoke all on function public.enforce_translation_workflow() from public, anon, authenticated;
grant execute on function public.enforce_translation_workflow() to service_role;
