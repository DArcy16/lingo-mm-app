export type SkillId =
  | "foundation"
  | "listening"
  | "speaking"
  | "reading"
  | "writing"
  | "boss-quiz";

export interface SkillTheme {
  id: SkillId;
  accentVar: string;
  softVar: string;
  borderVar: string;
  isGradient?: boolean;
  label: {
    en: string;
    mm: string;
  };
  paletteName: string;
  description: {
    en: string;
    mm: string;
  };
}

export const SKILL_THEMES: SkillTheme[] = [
  {
    id: "foundation",
    accentVar: "var(--skill-foundation)",
    softVar: "var(--skill-foundation-soft)",
    borderVar: "var(--skill-foundation-border)",
    label: {
      en: "Foundation",
      mm: "အခြေခံ",
    },
    paletteName: "Amber / Gold",
    description: {
      en: "Core vocabulary, pronunciation basics, and grammar building blocks.",
      mm: "အခြေခံဝေါဟာရ၊ အသံထွက်နှင့် သဒ္ဒါတည်ဆောက်ပုံများ။",
    },
  },
  {
    id: "listening",
    accentVar: "var(--skill-listening)",
    softVar: "var(--skill-listening-soft)",
    borderVar: "var(--skill-listening-border)",
    label: {
      en: "Listening",
      mm: "နားထောင်ခြင်း",
    },
    paletteName: "Blue",
    description: {
      en: "Natural speech comprehension, rhythm, and real-life conversations.",
      mm: "သဘာဝကျသော စကားပြောနားထောင်မှုနှင့် လက်တွေ့စကားဝိုင်းများ။",
    },
  },
  {
    id: "speaking",
    accentVar: "var(--skill-speaking)",
    softVar: "var(--skill-speaking-soft)",
    borderVar: "var(--skill-speaking-border)",
    label: {
      en: "Speaking",
      mm: "ပြောဆိုခြင်း",
    },
    paletteName: "Coral / Orange",
    description: {
      en: "Pronunciation drills, everyday dialogues, and confident expression.",
      mm: "အသံထွက်လေ့ကျင့်မှု၊ နေ့စဉ်စကားပြောနှင့် ယုံကြည်မှုရှိစွာ ပြောဆိုခြင်း။",
    },
  },
  {
    id: "reading",
    accentVar: "var(--skill-reading)",
    softVar: "var(--skill-reading-soft)",
    borderVar: "var(--skill-reading-border)",
    label: {
      en: "Reading",
      mm: "ဖတ်ရှုခြင်း",
    },
    paletteName: "Emerald",
    description: {
      en: "Guided passages, context clues, and bilingual comprehension notes.",
      mm: "စာပိုဒ်ဖတ်ရှုခြင်း၊ ဆက်စပ်နားလည်မှုနှင့် မြန်မာဘာသာ ရှင်းလင်းချက်များ။",
    },
  },
  {
    id: "writing",
    accentVar: "var(--skill-writing)",
    softVar: "var(--skill-writing-soft)",
    borderVar: "var(--skill-writing-border)",
    label: {
      en: "Writing",
      mm: "ရေးသားခြင်း",
    },
    paletteName: "Violet",
    description: {
      en: "Sentence crafting, clear structure, and practical written expression.",
      mm: "ဝါကျဖွဲ့စည်းမှု၊ ရှင်းလင်းသော အရေးအသားနှင့် လက်တွေ့စာရေးနည်းများ။",
    },
  },
  {
    id: "boss-quiz",
    accentVar: "var(--skill-boss-quiz)",
    softVar: "var(--skill-boss-quiz-soft)",
    borderVar: "var(--skill-boss-quiz-border)",
    isGradient: true,
    label: {
      en: "Boss Quiz",
      mm: "အဆုံးအဖြတ် ကွစ်ဇ်",
    },
    paletteName: "Rose / Gradient",
    description: {
      en: "Milestone challenges combining every skill with celebration rewards.",
      mm: "ကျွမ်းကျင်မှုအားလုံး ပေါင်းစပ်စစ်ဆေးသော စိန်ခေါ်မှုများ။",
    },
  },
];
