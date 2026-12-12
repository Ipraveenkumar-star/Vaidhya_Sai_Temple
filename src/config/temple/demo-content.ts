import type { L10n, SiteContent } from "./types";

const l = (en: string, ta: string, hi: string): L10n => ({ en, ta, hi });

/** DEMO content: every name, time, amount and event below is made up for the college demo. */
export const demoContent: SiteContent = {
  openingHours: [
    ...[1, 2, 3, 5, 6, 0].map((weekday) => ({
      weekday,
      sessions: [{ open: "06:00", close: "12:00" }, { open: "16:00", close: "21:00" }],
    })),
    { weekday: 4, sessions: [{ open: "06:00", close: "13:00" }, { open: "15:30", close: "21:30" }] },
  ],
  schedule: [
    { id: "morning-aarti", time: "06:00", title: l("Morning Aarti (demo)", "காலை ஆரத்தி (டெமோ)", "प्रातः आरती (डेमो)") },
    { id: "abhishekam", time: "07:30", title: l("Abhishekam (demo)", "அபிஷேகம் (டெமோ)", "अभिषेक (डेमो)") },
    { id: "noon-aarti", time: "12:00", title: l("Noon Aarti (demo)", "மதிய ஆரத்தி (டெமோ)", "मध्याह्न आरती (डेमो)") },
    { id: "thursday-bhajan", time: "18:00", days: [4], title: l("Thursday Special Bhajan (demo)", "வியாழன் சிறப்பு பஜனை (டெமோ)", "गुरुवार विशेष भजन (डेमो)") },
    { id: "evening-aarti", time: "18:30", title: l("Evening Aarti (demo)", "மாலை ஆரத்தி (டெமோ)", "सायं आरती (डेमो)") },
    { id: "shej-aarti", time: "20:30", title: l("Night Aarti (demo)", "இரவு ஆரத்தி (டெமோ)", "शयन आरती (डेमो)") },
  ],
  poojas: [
    { id: "archana", durationMin: 15, offeringPaise: 5100, requiresBooking: false,
      name: l("Archana (demo)", "அர்ச்சனை (டெமோ)", "अर्चना (डेमो)"),
      description: l("Offering of names and flowers on your behalf. Demo description.", "உங்கள் சார்பில் நாமங்களும் மலர்களும் சமர்ப்பிக்கப்படும். மாதிரி விளக்கம்.", "आपकी ओर से नाम और पुष्प अर्पण। नमूना विवरण।") },
    { id: "abhishekam", durationMin: 45, offeringPaise: 25100, requiresBooking: true,
      name: l("Abhishekam (demo)", "அபிஷேகம் (டெமோ)", "अभिषेक (डेमो)"),
      description: l("Ritual bathing of the deity. Needs a date request. Demo description.", "தெய்வ அபிஷேகம். தேதிக்கான கோரிக்கை தேவை. மாதிரி விளக்கம்.", "देव अभिषेक। तिथि का अनुरोध आवश्यक। नमूना विवरण।") },
    { id: "special-aarti", durationMin: 30, offeringPaise: 11100, requiresBooking: true,
      name: l("Special Aarti Seva (demo)", "சிறப்பு ஆரத்தி சேவை (டெமோ)", "विशेष आरती सेवा (डेमो)"),
      description: l("Sponsor an aarti in your family's name. Demo description.", "உங்கள் குடும்பத்தின் பெயரில் ஆரத்தி சேவை. மாதிரி விளக்கம்.", "अपने परिवार के नाम से आरती सेवा। नमूना विवरण।") },
    { id: "annadhanam", durationMin: 60, offeringPaise: null, requiresBooking: true,
      name: l("Annadhanam Seva (demo)", "அன்னதான சேவை (டெமோ)", "अन्नदान सेवा (डेमो)"),
      description: l("Sponsor a community meal. Amount depends on the number of people. Demo description.", "சமூக உணவுக்கு ஆதரவு. தொகை நபர்களின் எண்ணிக்கையைப் பொறுத்தது. மாதிரி விளக்கம்.", "सामुदायिक भोजन में सहयोग। राशि व्यक्तियों की संख्या पर निर्भर। नमूना विवरण।") },
  ],
  events: [
    { id: "karthigai", date: "2026-11-24", time: "18:00", title: l("Lamp Lighting Evening (demo)", "தீபம் ஏற்றும் மாலை (டெமோ)", "दीप प्रज्वलन संध्या (डेमो)"), summary: l("Past demo event.", "கடந்த மாதிரி நிகழ்வு.", "बीता हुआ नमूना कार्यक्रम।") },
    { id: "thursday-special", date: "2026-12-17", time: "18:00", title: l("Thursday Special Bhajan (demo)", "வியாழன் சிறப்பு பஜனை (டெமோ)", "गुरुवार विशेष भजन (डेमो)"), summary: l("Placeholder event for the demo.", "டெமோவுக்கான மாதிரி நிகழ்வு.", "डेमो के लिए नमूना कार्यक्रम।") },
    { id: "annadhanam", date: "2026-12-25", time: "12:30", title: l("Community Annadhanam (demo)", "சமூக அன்னதானம் (டெமோ)", "सामुदायिक अन्नदान (डेमो)"), summary: l("Placeholder event for the demo.", "டெமோவுக்கான மாதிரி நிகழ்வு.", "डेमो के लिए नमूना कार्यक्रम।") },
    { id: "pongal", date: "2027-01-14", time: "09:00", title: l("Pongal Celebration (demo)", "பொங்கல் விழா (டெமோ)", "पोंगल उत्सव (डेमो)"), summary: l("Placeholder event for the demo.", "டெமோவுக்கான மாதிரி நிகழ்வு.", "डेमो के लिए नमूना कार्यक्रम।") },
  ],
  announcements: [
    { id: "demo-notice", title: l("This is a demo announcement", "இது ஒரு டெமோ அறிவிப்பு", "यह एक डेमो सूचना है"), body: l("Real announcements will be added by temple management through the admin area.", "உண்மையான அறிவிப்புகளை கோயில் நிர்வாகம் நிர்வாகப் பகுதியில் சேர்க்கும்.", "वास्तविक सूचनाएँ मंदिर प्रबंधन प्रशासन क्षेत्र से जोड़ेगा।") },
    { id: "timing-notice", title: l("Timings are placeholders", "நேரங்கள் மாதிரியானவை", "समय केवल नमूना हैं"), body: l("Please confirm all timings with the temple before visiting.", "வருகைக்கு முன் அனைத்து நேரங்களையும் கோயிலில் உறுதிசெய்யுங்கள்.", "दर्शन से पहले सभी समय मंदिर से पुष्टि कर लें।") },
  ],
  gallery: [
    { id: "g1", category: "temple", caption: l("Temple (photo placeholder)", "கோயில் (புகைப்பட இடம்)", "मंदिर (फ़ोटो स्थान)") },
    { id: "g2", category: "pooja", caption: l("Pooja (photo placeholder)", "பூஜை (புகைப்பட இடம்)", "पूजा (फ़ोटो स्थान)") },
    { id: "g3", category: "events", caption: l("Events (photo placeholder)", "நிகழ்வுகள் (புகைப்பட இடம்)", "कार्यक्रम (फ़ोटो स्थान)") },
    { id: "g4", category: "festivals", caption: l("Festivals (photo placeholder)", "திருவிழாக்கள் (புகைப்பட இடம்)", "उत्सव (फ़ोटो स्थान)") },
    { id: "g5", category: "temple", caption: l("Temple entrance (photo placeholder)", "கோயில் நுழைவாயில் (புகைப்பட இடம்)", "मंदिर प्रवेश (फ़ोटो स्थान)") },
    { id: "g6", category: "pooja", caption: l("Aarti (photo placeholder)", "ஆரத்தி (புகைப்பட இடம்)", "आरती (फ़ोटो स्थान)") },
    { id: "g7", category: "events", caption: l("Annadhanam (photo placeholder)", "அன்னதானம் (புகைப்பட இடம்)", "अन्नदान (फ़ोटो स्थान)") },
    { id: "g8", category: "festivals", caption: l("Festival decoration (photo placeholder)", "திருவிழா அலங்காரம் (புகைப்பட இடம்)", "उत्सव सजावट (फ़ोटो स्थान)") },
  ],
  songs: [
    { id: "s1", kind: "aarti", languages: ["hi", "ta"], title: l("Sai Aarti (demo entry)", "சாயி ஆரத்தி (டெமோ பதிவு)", "साईं आरती (डेमो प्रविष्टि)") },
    { id: "s2", kind: "bhajan", languages: ["ta"], title: l("Tamil Sai Bhajan (demo entry)", "தமிழ் சாயி பஜனை (டெமோ பதிவு)", "तमिल साईं भजन (डेमो प्रविष्टि)") },
    { id: "s3", kind: "bhajan", languages: ["hi"], title: l("Hindi Sai Bhajan (demo entry)", "இந்தி சாயி பஜனை (டெமோ பதிவு)", "हिंदी साईं भजन (डेमो प्रविष्टि)") },
    { id: "s4", kind: "bhajan", languages: ["en"], title: l("English Sai Bhajan (demo entry)", "ஆங்கில சாயி பஜனை (டெமோ பதிவு)", "अंग्रेज़ी साईं भजन (डेमो प्रविष्टि)") },
  ],
  donationCategories: [
    { id: "annadhanam", name: l("Annadhanam", "அன்னதானம்", "अन्नदान"), description: l("Free community meals.", "இலவச சமூக உணவு.", "निःशुल्क सामुदायिक भोजन।") },
    { id: "maintenance", name: l("Temple upkeep", "கோயில் பராமரிப்பு", "मंदिर रखरखाव"), description: l("Cleaning, repairs and daily needs.", "தூய்மை, பழுது, தினசரி தேவைகள்.", "सफ़ाई, मरम्मत और दैनिक आवश्यकताएँ।") },
    { id: "festivals", name: l("Festivals and events", "திருவிழாக்களும் நிகழ்வுகளும்", "उत्सव और आयोजन"), description: l("Decoration, prasad and arrangements.", "அலங்காரம், பிரசாதம், ஏற்பாடுகள்.", "सजावट, प्रसाद और व्यवस्थाएँ।") },
    { id: "general", name: l("General offering", "பொது காணிக்கை", "सामान्य अर्पण"), description: l("Used where the temple needs it most.", "கோயிலுக்கு மிகத் தேவையான இடத்தில் பயன்படுத்தப்படும்.", "जहाँ मंदिर को सबसे अधिक आवश्यकता हो।") },
  ],
};
