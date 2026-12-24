export type Language = "en" | "mm";

export interface NavStrings {
  dashboard: string;
  roadmap: string;
  dailyReview: string;
  reviews: string;
  streak: string;
  days: string;
  toggleTheme: string;
  toggleLang: string;
}

export interface CopyBundle {
  brandName: string;
  brandTagline: string;
  nav: NavStrings;
  home: {
    badge: string;
    titleStart: string;
    titleHighlight: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    celebrateBtn: string;
    skillsHeading: string;
    skillsSubheading: string;
    skillThemeLabel: string;
    readyLabel: string;
  };
  roadmapPage: {
    badge: string;
    title: string;
    subtitle: string;
  };
  reviewPage: {
    badge: string;
    title: string;
    subtitle: string;
  };
  footer: {
    description: string;
    navigation: string;
    skills: string;
    staticNote: string;
    copyright: string;
  };
}

export const COPY: Record<Language, CopyBundle> = {
  en: {
    brandName: "Lingo MM",
    brandTagline: "Myanmar-first English mastery",
    nav: {
      dashboard: "Dashboard",
      roadmap: "Roadmap",
      dailyReview: "Daily Review",
      reviews: "Reviews",
      streak: "Streak",
      days: "days",
      toggleTheme: "Toggle color theme",
      toggleLang: "Switch language",
    },
    home: {
      badge: "Static-ready learning foundation",
      titleStart: "Learn English with ",
      titleHighlight: "clarity & confidence",
      subtitle:
        "A bilingual English learning platform crafted for Myanmar learners across six core skill tracks, built with modern typography and smooth interactions.",
      primaryCta: "Explore Roadmap",
      secondaryCta: "Daily Review",
      celebrateBtn: "Test Streak Spark",
      skillsHeading: "Six Skill Themes",
      skillsSubheading:
        "Each learning track carries its own color identity so you always know what skill you are practicing.",
      skillThemeLabel: "Skill Theme",
      readyLabel: "Theme Ready",
    },
    roadmapPage: {
      badge: "Curriculum Workspace",
      title: "Learning Roadmap",
      subtitle:
        "This route is initialized and ready for your guided English skill progression modules.",
    },
    reviewPage: {
      badge: "Retention Workspace",
      title: "Daily Review",
      subtitle:
        "This route is initialized and ready for your daily spaced review and streak practice.",
    },
    footer: {
      description:
        "Designed for comfortable Burmese and English reading with high-craft animations and instant static delivery.",
      navigation: "Navigation",
      skills: "Skill Tracks",
      staticNote: "100% Client-Side Static Build",
      copyright: "Lingo MM. Built for Myanmar learners.",
    },
  },
  mm: {
    brandName: "Lingo MM",
    brandTagline: "မြန်မာလေ့လာသူများအတွက် အင်္ဂလိပ်စာ ပလက်ဖောင်း",
    nav: {
      dashboard: "ဒက်ရှ်ဘုတ်",
      roadmap: "လမ်းပြမြေပုံ",
      dailyReview: "နေ့စဉ်ပြန်လေ့ကျင့်",
      reviews: "သုံးသပ်ချက်များ",
      streak: "ဆက်တိုက်ရက်",
      days: "ရက်",
      toggleTheme: "အလင်း/အမှောင် ပြောင်းရန်",
      toggleLang: "ဘာသာစကား ပြောင်းရန်",
    },
    home: {
      badge: "မြန်မာစာ ဖတ်ရှုရလွယ်ကူသော ဒီဇိုင်းစနစ်",
      titleStart: "အင်္ဂလိပ်စာကို ",
      titleHighlight: "ရှင်းလင်းစွာ လေ့လာပါ",
      subtitle:
        "မြန်မာလေ့လာသူများအတွက် သီးသန့်ဖန်တီးထားသော ကျွမ်းကျင်မှု ၆ ခုပါ အင်္ဂလိပ်စာ သင်ယူမှု ပလက်ဖောင်းဖြစ်ပါသည်။",
      primaryCta: "လမ်းပြမြေပုံ ကြည့်ရန်",
      secondaryCta: "နေ့စဉ်ပြန်လေ့ကျင့်ရန်",
      celebrateBtn: "ဂုဏ်ပြုမီးပွား စမ်းကြည့်ရန်",
      skillsHeading: "ကျွမ်းကျင်မှု အရောင် ၆ မျိုး",
      skillsSubheading:
        "သင်ယူနေသည့် ကျွမ်းကျင်မှုအမျိုးအစားကို တစ်ချက်ကြည့်ရုံဖြင့် သိနိုင်စေရန် အရောင်တစ်မျိုးစီ ခွဲခြားထားပါသည်။",
      skillThemeLabel: "ကျွမ်းကျင်မှု အပိုင်း",
      readyLabel: "အသင့်ဖြစ်ပြီ",
    },
    roadmapPage: {
      badge: "သင်ခန်းစာ လမ်းကြောင်း",
      title: "လမ်းပြမြေပုံ",
      subtitle:
        "ဤစာမျက်နှာသည် သင်ခန်းစာအဆင့်လိုက် လမ်းပြမြေပုံကို ထည့်သွင်းရန် အသင့်ဖြစ်နေပါပြီ။",
    },
    reviewPage: {
      badge: "မှတ်ဉာဏ်ထိန်းသိမ်းမှု",
      title: "နေ့စဉ်ပြန်လေ့ကျင့်ခြင်း",
      subtitle:
        "ဤစာမျက်နှာသည် နေ့စဉ်ပြန်လေ့ကျင့်မှုနှင့် ဆက်တိုက်ရက်မှတ်တမ်းအတွက် အသင့်ဖြစ်နေပါပြီ။",
    },
    footer: {
      description:
        "မြန်မာယူနီကုဒ်နှင့် အင်္ဂလိပ်စာကို သက်တောင့်သက်သာ ဖတ်ရှုနိုင်စေရန်နှင့် လျင်မြန်စွာ အသုံးပြုနိုင်စေရန် တည်ဆောက်ထားပါသည်။",
      navigation: "စာမျက်နှာများ",
      skills: "ကျွမ်းကျင်မှုများ",
      staticNote: "၁၀၀% Client-Side Static စနစ်",
      copyright: "Lingo MM။ မြန်မာလေ့လာသူများအတွက် ဖန်တီးထားသည်။",
    },
  },
};
