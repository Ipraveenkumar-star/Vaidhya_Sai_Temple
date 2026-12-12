\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = notice;
-- Uses the staff created in 200_security_tests.sql:
--   a1 super admin, a2 editor, a3 booking manager

\echo '== 14. Translation review workflow =='

-- Seed-style insert (no logged-in person) keeps the statuses it is given
insert into public.events (slug, event_date, title, is_published, i18n_status)
values ('wf-seed', public.ist_today() + 20, '{"en":"Seed","ta":"விதை","hi":"बीज"}', true, '{"ta":"temple_approved","en":"temple_approved","hi":"reviewed"}');
select t.ok((select i18n_status ->> 'ta' from public.events where slug = 'wf-seed') = 'temple_approved', 'server/seed inserts may set any status');

-- Editor creates an item and tries to sneak in "approved"
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a2', false);
set role authenticated;
insert into public.events (slug, event_date, title, is_published, i18n_status)
values ('wf-editor', public.ist_today() + 21, '{"en":"Hello","ta":"வணக்கம்"}', true, '{"ta":"temple_approved","en":"temple_approved","hi":"reviewed"}');
select t.ok((select i18n_status from public.events where slug = 'wf-editor') = '{"ta":"draft","en":"draft","hi":"draft"}'::jsonb, 'items created by an editor always start as draft in every language');

select t.ok(t.affected($$update public.events set i18n_status = '{"ta":"reviewed","en":"draft","hi":"draft"}' where slug = 'wf-editor'$$) = 1, 'editor can mark a language as reviewed');
select t.refused($$update public.events set i18n_status = '{"ta":"temple_approved","en":"draft","hi":"draft"}' where slug = 'wf-editor'$$, 'editor CANNOT approve a language', 'only_super_admin_can_approve');
reset role;

-- Super admin approves
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
set role authenticated;
select t.ok(t.affected($$update public.events set i18n_status = '{"ta":"temple_approved","en":"temple_approved","hi":"draft"}' where slug = 'wf-editor'$$) = 1, 'super admin can approve');
reset role;
select t.ok((select i18n_status ->> 'ta' from public.events where slug = 'wf-editor') = 'temple_approved', 'approval was stored');

-- Editor cannot withdraw approval, but editing the text sends it back to draft
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a2', false);
set role authenticated;
select t.refused($$update public.events set i18n_status = '{"ta":"reviewed","en":"temple_approved","hi":"draft"}' where slug = 'wf-editor'$$, 'editor cannot withdraw an approval', 'only_super_admin_can_withdraw_approval');
select t.ok(t.affected($$update public.events set title = '{"en":"Hello","ta":"வணக்கம் நண்பர்களே"}' where slug = 'wf-editor'$$) = 1, 'editor can edit approved text');
reset role;
select t.ok((select i18n_status ->> 'ta' from public.events where slug = 'wf-editor') = 'draft', 'edited Tamil text automatically went back to DRAFT');
select t.ok((select i18n_status ->> 'en' from public.events where slug = 'wf-editor') = 'temple_approved', 'editing Tamil did NOT change the English approval');

-- Super admin: edit alone resets; edit + explicit approve keeps
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
set role authenticated;
update public.events set i18n_status = '{"ta":"temple_approved","en":"temple_approved","hi":"draft"}' where slug = 'wf-editor';
update public.events set title = '{"en":"Hello","ta":"வணக்கம் அனைவருக்கும்"}' where slug = 'wf-editor';
reset role;
select t.ok((select i18n_status ->> 'ta' from public.events where slug = 'wf-editor') = 'draft', 'even a super admin editing text resets that language to draft');
set role authenticated;
update public.events set title = '{"en":"Hello","ta":"வணக்கம் அனைவருக்கும் இனிய நாள்"}', i18n_status = '{"ta":"temple_approved","en":"temple_approved","hi":"draft"}' where slug = 'wf-editor';
reset role;
select t.ok((select i18n_status ->> 'ta' from public.events where slug = 'wf-editor') = 'temple_approved', 'super admin can edit AND re-approve in one save');

-- Other tables are covered too; booking manager on pooja_types
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a3', false);
set role authenticated;
select t.refused($$update public.pooja_types set i18n_status = '{"ta":"temple_approved","en":"draft","hi":"draft"}' where slug = 't-pooja'$$, 'booking manager cannot approve pooja translations', 'only_super_admin_can_approve');
select t.ok(t.affected($$update public.pooja_types set name = '{"en":"Test Pooja","ta":"சோதனை"}' where slug = 't-pooja'$$) = 1, 'booking manager can edit pooja names');
reset role;
select t.ok((select i18n_status ->> 'ta' from public.pooja_types where slug = 't-pooja') = 'draft', 'new Tamil pooja name is draft');

-- Settings table (3 translated columns) and the audit trail of status changes
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
set role authenticated;
insert into public.temple_settings (id, name) values (1, '{"en":"Temple","ta":"கோயில்"}');
update public.temple_settings set i18n_status = '{"ta":"temple_approved","en":"temple_approved","hi":"draft"}' where id = 1;
update public.temple_settings set tagline = '{"en":"Peace","ta":"அமைதி"}' where id = 1;
select t.ok(t.rows($$select 1 from public.admin_audit_logs where entity = 'events' and details->'changed' ? 'i18n_status'$$) >= 3, 'status changes appear in the audit log');
reset role;
select t.ok((select i18n_status ->> 'ta' from public.temple_settings where id = 1) = 'draft', 'editing the settings tagline resets Tamil to draft');
select t.ok((select i18n_status ->> 'en' from public.temple_settings where id = 1) = 'draft', 'a newly added English tagline also needs review');

\echo 'ALL WORKFLOW TESTS PASSED'
