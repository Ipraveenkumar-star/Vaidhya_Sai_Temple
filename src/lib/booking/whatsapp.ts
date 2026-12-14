import { whatsappDigits } from "./phone";

export type BookingLang = "ta" | "en" | "hi";
export type DecisionStatus = "pending" | "confirmed" | "rejected" | "cancelled" | "completed";

/**
 * A ready-to-send message for staff to share with the devotee through the free WhatsApp "click to chat"
 * link. No WhatsApp account integration or paid service is involved: staff press Send themselves.
 */
export function whatsappMessage(lang: BookingLang, p: { reference: string; pooja: string; when: string; status: DecisionStatus; note?: string | null }): string {
  const verb: Record<BookingLang, Record<DecisionStatus, string>> = {
    en: { confirmed: "has been CONFIRMED", rejected: "could not be accepted", cancelled: "has been cancelled", completed: "is marked completed", pending: "has been received and is awaiting approval" },
    ta: { confirmed: "உறுதிசெய்யப்பட்டது", rejected: "ஏற்க இயலவில்லை", cancelled: "ரத்து செய்யப்பட்டது", completed: "நிறைவடைந்ததாகக் குறிக்கப்பட்டது", pending: "பெறப்பட்டது; ஒப்புதலுக்காகக் காத்திருக்கிறது" },
    hi: { confirmed: "पुष्ट कर दिया गया है", rejected: "स्वीकार नहीं किया जा सका", cancelled: "रद्द कर दिया गया है", completed: "पूर्ण के रूप में दर्ज है", pending: "प्राप्त हो गया है और स्वीकृति की प्रतीक्षा में है" },
  };
  const head = { en: "Om Sai Ram.", ta: "ஓம் சாயி ராம்.", hi: "ॐ साईं राम।" }[lang];
  const body = {
    en: `Your pooja request ${p.reference} (${p.pooja}, ${p.when}) ${verb.en[p.status]}.`,
    ta: `உங்கள் பூஜை கோரிக்கை ${p.reference} (${p.pooja}, ${p.when}) ${verb.ta[p.status]}.`,
    hi: `आपका पूजा अनुरोध ${p.reference} (${p.pooja}, ${p.when}) ${verb.hi[p.status]}।`,
  }[lang];
  const note = p.note ? `\n${p.note}` : "";
  return `${head}\n${body}${note}`;
}

export function whatsappLink(phone: string, message: string): string {
  return `https://wa.me/${whatsappDigits(phone)}?text=${encodeURIComponent(message)}`;
}
