-- =====================================================================
-- seed.sql — DEMO DATA ONLY (every row has is_demo = true).
-- Run AFTER the 5 migrations. Safe to run once. Before a real launch run
-- supabase/clear_demo.sql to remove all of it. Nothing here is official.
-- =====================================================================

insert into public.temple_settings (id, name, tagline, address_line, city, state, postcode, map_query, is_demo)
values (1,
  '{"en":"Shirdi Chenguttai Vaidhiya Saaye Temple","ta":"ஷீரடி செங்குட்டை வைத்திய சாயி கோயில்","hi":"शिरडी चेंगुट्टै वैद्य साईं मंदिर"}',
  '{"en":"A place of prayer, service and peace for all devotees.","ta":"அனைத்து பக்தர்களுக்கும் பிரார்த்தனை, சேவை, அமைதிக்கான இடம்.","hi":"सभी भक्तों के लिए प्रार्थना, सेवा और शांति का स्थान।"}',
  '{"en":"KRS Nagar, Chenguttai","ta":"கே.ஆர்.எஸ் நகர், செங்குட்டை","hi":"के.आर.एस. नगर, चेंगुट्टै"}',
  'Katpadi, Vellore', 'Tamil Nadu', '632007',
  'Shirdi Vaidya Sayee Temple KRS Nagar Katpadi Vellore', true)
on conflict (id) do nothing;

-- Opening hours: Mon-Wed, Fri-Sun 06:00-12:00 & 16:00-21:00; Thursday longer.
insert into public.opening_hours (weekday, session_no, open_time, close_time, is_demo)
select d, 1, case when d = 4 then '06:00' else '06:00' end::time, case when d = 4 then '13:00' else '12:00' end::time, true from generate_series(0, 6) d
union all
select d, 2, case when d = 4 then '15:30' else '16:00' end::time, case when d = 4 then '21:30' else '21:00' end::time, true from generate_series(0, 6) d;

insert into public.daily_poojas (at_time, title, weekdays, is_published, is_demo) values
  ('06:00', '{"en":"Morning Aarti (demo)","ta":"காலை ஆரத்தி (டெமோ)","hi":"प्रातः आरती (डेमो)"}', null, true, true),
  ('07:30', '{"en":"Abhishekam (demo)","ta":"அபிஷேகம் (டெமோ)","hi":"अभिषेक (डेमो)"}', null, true, true),
  ('12:00', '{"en":"Noon Aarti (demo)","ta":"மதிய ஆரத்தி (டெமோ)","hi":"मध्याह्न आरती (डेमो)"}', null, true, true),
  ('18:00', '{"en":"Thursday Special Bhajan (demo)","ta":"வியாழன் சிறப்பு பஜனை (டெமோ)","hi":"गुरुवार विशेष भजन (डेमो)"}', array[4]::smallint[], true, true),
  ('18:30', '{"en":"Evening Aarti (demo)","ta":"மாலை ஆரத்தி (டெமோ)","hi":"सायं आरती (डेमो)"}', null, true, true),
  ('20:30', '{"en":"Night Aarti (demo)","ta":"இரவு ஆரத்தி (டெமோ)","hi":"शयन आरती (डेमो)"}', null, true, true);

insert into public.pooja_types (slug, name, description, duration_min, offering_paise, requires_booking, is_published, is_demo) values
  ('archana-demo', '{"en":"Archana (demo)","ta":"அர்ச்சனை (டெமோ)","hi":"अर्चना (डेमो)"}',
   '{"en":"Offering of names and flowers on your behalf. Demo description.","ta":"உங்கள் சார்பில் நாமங்களும் மலர்களும் சமர்ப்பிக்கப்படும். மாதிரி விளக்கம்.","hi":"आपकी ओर से नाम और पुष्प अर्पण। नमूना विवरण।"}', 15, 5100, false, true, true),
  ('abhishekam-demo', '{"en":"Abhishekam (demo)","ta":"அபிஷேகம் (டெமோ)","hi":"अभिषेक (डेमो)"}',
   '{"en":"Ritual bathing of the deity. Needs a date request. Demo description.","ta":"தெய்வ அபிஷேகம். தேதிக்கான கோரிக்கை தேவை. மாதிரி விளக்கம்.","hi":"देव अभिषेक। तिथि का अनुरोध आवश्यक। नमूना विवरण।"}', 45, 25100, true, true, true),
  ('special-aarti-demo', '{"en":"Special Aarti Seva (demo)","ta":"சிறப்பு ஆரத்தி சேவை (டெமோ)","hi":"विशेष आरती सेवा (डेमो)"}',
   '{"en":"Sponsor an aarti in your family name. Demo description.","ta":"உங்கள் குடும்பத்தின் பெயரில் ஆரத்தி சேவை. மாதிரி விளக்கம்.","hi":"अपने परिवार के नाम से आरती सेवा। नमूना विवरण।"}', 30, 11100, true, true, true),
  ('annadhanam-demo', '{"en":"Annadhanam Seva (demo)","ta":"அன்னதான சேவை (டெமோ)","hi":"अन्नदान सेवा (डेमो)"}',
   '{"en":"Sponsor a community meal. Demo description.","ta":"சமூக உணவுக்கு ஆதரவு. மாதிரி விளக்கம்.","hi":"सामुदायिक भोजन में सहयोग। नमूना विवरण।"}', 60, null, true, true, true);

-- Bookable demo slots: the next 8 weeks, Thursdays and Sundays, capacity 5.
insert into public.availability_slots (pooja_type_id, slot_date, start_time, capacity, is_demo)
select p.id, d::date, '08:00'::time, 5, true
from public.pooja_types p
cross join generate_series(public.ist_today(), public.ist_today() + 56, interval '1 day') d
where p.requires_booking and p.is_demo and extract(dow from d) in (0, 4);

insert into public.events (slug, event_date, start_time, title, summary, is_published, is_demo) values
  ('thursday-special-demo', public.ist_today() + 9,  '18:00', '{"en":"Thursday Special Bhajan (demo)","ta":"வியாழன் சிறப்பு பஜனை (டெமோ)","hi":"गुरुवार विशेष भजन (डेमो)"}', '{"en":"Placeholder event for the demo.","ta":"டெமோவுக்கான மாதிரி நிகழ்வு.","hi":"डेमो के लिए नमूना कार्यक्रम।"}', true, true),
  ('annadhanam-demo',        public.ist_today() + 17, '12:30', '{"en":"Community Annadhanam (demo)","ta":"சமூக அன்னதானம் (டெமோ)","hi":"सामुदायिक अन्नदान (डेमो)"}', '{"en":"Placeholder event for the demo.","ta":"டெமோவுக்கான மாதிரி நிகழ்வு.","hi":"डेमो के लिए नमूना कार्यक्रम।"}', true, true),
  ('pongal-demo',            public.ist_today() + 37, '09:00', '{"en":"Pongal Celebration (demo)","ta":"பொங்கல் விழா (டெமோ)","hi":"पोंगल उत्सव (डेमो)"}', '{"en":"Placeholder event for the demo.","ta":"டெமோவுக்கான மாதிரி நிகழ்வு.","hi":"डेमो के लिए नमूना कार्यक्रम।"}', true, true);

insert into public.announcements (title, body, is_published, is_demo) values
  ('{"en":"This is a demo announcement","ta":"இது ஒரு டெமோ அறிவிப்பு","hi":"यह एक डेमो सूचना है"}',
   '{"en":"Real announcements will be added by temple management through the admin area.","ta":"உண்மையான அறிவிப்புகளை கோயில் நிர்வாகம் நிர்வாகப் பகுதியில் சேர்க்கும்.","hi":"वास्तविक सूचनाएँ मंदिर प्रबंधन प्रशासन क्षेत्र से जोड़ेगा।"}', true, true),
  ('{"en":"Timings are placeholders","ta":"நேரங்கள் மாதிரியானவை","hi":"समय केवल नमूना हैं"}',
   '{"en":"Please confirm all timings with the temple before visiting.","ta":"வருகைக்கு முன் அனைத்து நேரங்களையும் கோயிலில் உறுதிசெய்யுங்கள்.","hi":"दर्शन से पहले सभी समय मंदिर से पुष्टि कर लें।"}', true, true);

insert into public.donation_categories (slug, name, description, is_published, is_demo, sort_order) values
  ('annadhanam', '{"en":"Annadhanam","ta":"அன்னதானம்","hi":"अन्नदान"}', '{"en":"Free community meals.","ta":"இலவச சமூக உணவு.","hi":"निःशुल्क सामुदायिक भोजन।"}', true, true, 1),
  ('maintenance', '{"en":"Temple upkeep","ta":"கோயில் பராமரிப்பு","hi":"मंदिर रखरखाव"}', '{"en":"Cleaning, repairs and daily needs.","ta":"தூய்மை, பழுது, தினசரி தேவைகள்.","hi":"सफ़ाई, मरम्मत और दैनिक आवश्यकताएँ।"}', true, true, 2),
  ('festivals', '{"en":"Festivals and events","ta":"திருவிழாக்களும் நிகழ்வுகளும்","hi":"उत्सव और आयोजन"}', '{"en":"Decoration, prasad and arrangements.","ta":"அலங்காரம், பிரசாதம், ஏற்பாடுகள்.","hi":"सजावट, प्रसाद और व्यवस्थाएँ।"}', true, true, 3),
  ('general', '{"en":"General offering","ta":"பொது காணிக்கை","hi":"सामान्य अर्पण"}', '{"en":"Used where the temple needs it most.","ta":"கோயிலுக்கு மிகத் தேவையான இடத்தில் பயன்படுத்தப்படும்.","hi":"जहाँ मंदिर को सबसे अधिक आवश्यकता हो।"}', true, true, 4);

-- Songs: titles only. No lyrics or audio (rights not confirmed).
insert into public.songs (title, kind, languages, is_published, is_demo) values
  ('{"en":"Sai Aarti (demo entry)","ta":"சாயி ஆரத்தி (டெமோ பதிவு)","hi":"साईं आरती (डेमो प्रविष्टि)"}', 'aarti', array['hi','ta'], true, true),
  ('{"en":"Tamil Sai Bhajan (demo entry)","ta":"தமிழ் சாயி பஜனை (டெமோ பதிவு)","hi":"तमिल साईं भजन (डेमो प्रविष्टि)"}', 'bhajan', array['ta'], true, true),
  ('{"en":"Hindi Sai Bhajan (demo entry)","ta":"இந்தி சாயி பஜனை (டெமோ பதிவு)","hi":"हिंदी साईं भजन (डेमो प्रविष्टि)"}', 'bhajan', array['hi'], true, true),
  ('{"en":"English Sai Bhajan (demo entry)","ta":"ஆங்கில சாயி பஜனை (டெமோ பதிவு)","hi":"अंग्रेज़ी साईं भजन (डेमो प्रविष्टि)"}', 'bhajan', array['en'], true, true);

insert into public.pages (slug, title, body, is_published, is_demo) values
  ('about-story',
   '{"en":"Our story","ta":"எங்கள் வரலாறு","hi":"हमारी कथा"}',
   '{"en":"The history of the temple will be written here after temple management provides and approves it.","ta":"கோயில் நிர்வாகம் வழங்கி ஒப்புதல் அளித்த பின் கோயிலின் வரலாறு இங்கே எழுதப்படும்.","hi":"मंदिर प्रबंधन द्वारा जानकारी देने और स्वीकृति के बाद मंदिर का इतिहास यहाँ लिखा जाएगा।"}', true, true);
