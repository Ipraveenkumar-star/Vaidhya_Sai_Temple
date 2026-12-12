import type { TempleDetails } from "./types";

/**
 * DEMO details — made-up placeholders for the college demo.
 * Nothing in this file is official temple information.
 */
export const demoTemple: TempleDetails = {
  mode: "demo",
  name: {
    en: "Shirdi Chenguttai Vaidhiya Saaye Temple",
    ta: "ஷீரடி செங்குட்டை வைத்திய சாயி கோயில்",
    hi: "शिरडी चेंगुट्टै वैद्य साईं मंदिर",
  },
  tagline: {
    en: "A place of prayer, service and peace for all devotees.",
    ta: "அனைத்து பக்தர்களுக்கும் பிரார்த்தனை, சேவை, அமைதிக்கான இடம்.",
    hi: "सभी भक्तों के लिए प्रार्थना, सेवा और शांति का स्थान।",
  },
  address: {
    line1: {
      en: "KRS Nagar, Chenguttai",
      ta: "கே.ஆர்.எஸ் நகர், செங்குட்டை",
      hi: "के.आर.एस. नगर, चेंगुट्टै",
    },
    city: "Katpadi, Vellore",
    state: "Tamil Nadu",
    postcode: "632007",
    country: "India",
  },
  contact: { phone: "", email: "", whatsapp: "" },
  social: { facebook: "", instagram: "", youtube: "" },
  map: { query: "Shirdi Vaidya Sayee Temple KRS Nagar Katpadi Vellore", coordinatesVerified: false },
  verified: { timings: false, address: false, contact: false, history: false },
};

export { demoContent } from "./demo-content";
