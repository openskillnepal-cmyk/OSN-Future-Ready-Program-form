export interface Dictionary {
  brand: {
    orgName: string;
    programmeName: string;
    tagline: string;
    municipality: string;
  };
  nav: {
    home: string;
    apply: string;
    checkStatus: string;
    privacy: string;
    admin: string;
    languageLabel: string;
  };
  common: {
    applyNow: string;
    checkStatus: string;
    learnMore: string;
    loading: string;
    backHome: string;
  };
  home: {
    badge: string;
    heroTitle: string;
    heroSubtitle: string;
    highlightsTitle: string;
    physicalSeatsLabel: string;
    physicalSeatsValue: string;
    wardsLabel: string;
    wardsValue: string;
    formatLabel: string;
    formatValue: string;
    pathwayNote: string;
  };
  footer: {
    organizedBy: string;
    partner: string;
    rights: string;
    privacyLink: string;
  };
}

export const en: Dictionary = {
  brand: {
    orgName: "Open Skill Nepal Pvt. Ltd.",
    programmeName: "OSN Future Ready Programme 2026",
    tagline: "Preparing Students to Build the Future with AI.",
    municipality: "Urlabari Municipality, Morang, Nepal",
  },
  nav: {
    home: "Home",
    apply: "Apply Now",
    checkStatus: "Application Status",
    privacy: "Privacy",
    admin: "Admin Portal",
    languageLabel: "नेपाली",
  },
  common: {
    applyNow: "Apply for 2026 Cohort",
    checkStatus: "Check Application Status",
    learnMore: "Explore Programme",
    loading: "Loading...",
    backHome: "Back to Home",
  },
  home: {
    badge: "Urlabari Municipality • Wards 1–9",
    heroTitle: "OSN Future Ready Programme 2026",
    heroSubtitle:
      "Preparing Students to Build the Future with AI. A two-day intensive public AI training initiative by Open Skill Nepal Pvt. Ltd. in partnership with Urlabari Municipality.",
    highlightsTitle: "Programme Snapshot",
    physicalSeatsLabel: "Physical Training Seats",
    physicalSeatsValue: "Up to 50 Selected",
    wardsLabel: "Municipal Coverage",
    wardsValue: "All 9 Wards",
    formatLabel: "Training Format",
    formatValue: "2-Day Practical + Online Pathway",
    pathwayNote:
      "Up to 50 candidates are selected for the physical training cohort. Other eligible applicants reviewed by administrators may be assigned to the online training pathway.",
  },
  footer: {
    organizedBy: "Organized by Open Skill Nepal Pvt. Ltd.",
    partner: "Municipal Partner: Urlabari Municipality, Morang",
    rights: "© 2026 Open Skill Nepal Pvt. Ltd. All rights reserved.",
    privacyLink: "Privacy & Data Protection",
  },
};
