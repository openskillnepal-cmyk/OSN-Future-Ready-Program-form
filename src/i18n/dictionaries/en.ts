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
    mandatoryNote: string;
    optionalTag: string;
    requiredTag: string;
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
    introTitle: string;
    introBody: string;
    whyAiTitle: string;
    whyAiSubtitle: string;
    whyAiItems: Array<{ title: string; description: string }>;
    usingVsBuildingTitle: string;
    usingAiTitle: string;
    usingAiBody: string;
    buildingAiTitle: string;
    buildingAiBody: string;
    objectivesTitle: string;
    objectives: string[];
    trainingTitle: string;
    trainingSubtitle: string;
    day1Badge: string;
    day1Title: string;
    day1Items: string[];
    day1OutcomeLabel: string;
    day1Outcome: string;
    day2Badge: string;
    day2Title: string;
    day2Items: string[];
    day2OutcomeLabel: string;
    day2Outcome: string;
    closingShowcaseTitle: string;
    closingShowcaseBody: string;
    methodologyTitle: string;
    methodologySubtitle: string;
    methodologyCards: Array<{ title: string; description: string }>;
    learnTitle: string;
    learnItems: string[];
    participationTitle: string;
    physicalCardTitle: string;
    physicalCardBody: string;
    onlineCardTitle: string;
    onlineCardBody: string;
    processTitle: string;
    processSteps: Array<{ step: string; title: string; description: string }>;
    whoShouldTitle: string;
    whoShouldSubtitle: string;
    whoShouldItems: string[];
    wardsTitle: string;
    wardsSubtitle: string;
    aboutTitle: string;
    aboutBody: string;
    faqTitle: string;
    faqs: Array<{ q: string; a: string }>;
    contactTitle: string;
    contactSubtitle: string;
    datesLabel: string;
    venueLabel: string;
    feeLabel: string;
    eligibilityLabel: string;
    emailLabel: string;
    phoneLabel: string;
    finalCtaTitle: string;
    finalCtaBody: string;
  };
  apply: {
    title: string;
    subtitle: string;
    closedTitle: string;
    closedBody: string;
    personalSection: string;
    fullNameLabel: string;
    dobLabel: string;
    mobileLabel: string;
    mobileHint: string;
    emailLabel: string;
    citizenshipNumberLabel: string;
    fatherNameLabel: string;
    motherNameLabel: string;
    grandfatherNameLabel: string;
    locationSection: string;
    wardLabel: string;
    wardPlaceholder: string;
    municipalityLabel: string;
    backgroundSection: string;
    institutionLabel: string;
    qualificationLabel: string;
    qualificationPlaceholder: string;
    qualificationOptions: {
      SEE: string;
      PLUS_TWO: string;
      DIPLOMA: string;
      BACHELOR: string;
      MASTER: string;
      PHD: string;
      OTHER: string;
    };
    statusLabel: string;
    statusPlaceholder: string;
    aiExperienceLabel: string;
    aiDetailsLabel: string;
    pathwayLabel: string;
    pathwayAny: string;
    pathwayPhysical: string;
    pathwayOnline: string;
    motivationLabel: string;
    motivationHint: string;
    guardianSection: string;
    guardianNotice: string;
    guardianNameLabel: string;
    guardianPhoneLabel: string;
    guardianConsentLabel: string;
    privacyAck: string;
    submitButton: string;
    submittingButton: string;
    successTitle: string;
    successBody: string;
    referenceLabel: string;
    keepReferenceNote: string;
    trackButton: string;
    submitAnother: string;
    aiLevels: {
      NONE: string;
      BEGINNER: string;
      INTERMEDIATE: string;
      ADVANCED: string;
    };
  };
  status: {
    title: string;
    subtitle: string;
    referenceLabel: string;
    referencePlaceholder: string;
    mobileLabel: string;
    mobilePlaceholder: string;
    submitButton: string;
    checkingButton: string;
    applicantLabel: string;
    wardLabel: string;
    submittedLabel: string;
    timelineTitle: string;
    statusLabels: Record<string, string>;
    statusDescriptions: Record<string, string>;
  };
  privacy: {
    title: string;
    subtitle: string;
    sections: Array<{ title: string; body: string }>;
    contactTitle: string;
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
    mandatoryNote: "Fields marked with * are mandatory.",
    optionalTag: "Optional",
    requiredTag: "Required",
  },
  home: {
    badge: "Urlabari Municipality, Morang, Koshi Province • Wards 1–9",
    heroTitle: "OSN Future Ready Programme 2026",
    heroSubtitle:
      "Preparing Students to Build the Future with AI. A two-day municipality-wide public AI training programme organized by Open Skill Nepal (OSN) across all nine wards of Urlabari Municipality, Morang, Koshi Province, Nepal.",
    highlightsTitle: "Programme Snapshot",
    physicalSeatsLabel: "Physical Training Seats",
    physicalSeatsValue: "Up to 50 Selected",
    wardsLabel: "Geographic Coverage",
    wardsValue: "All 9 Wards of Urlabari",
    formatLabel: "Duration & Format",
    formatValue: "2-Day Public AI Training",
    pathwayNote:
      "Up to 50 applicants will be selected for the physical training programme. Other eligible applicants who are not selected for physical training may be considered for subsequent live online training sessions under administrator review.",
    introTitle: "About the Programme",
    introBody:
      "OSN Future Ready Programme 2026 is a two-day municipality-wide public AI training initiative organized by Open Skill Nepal (OSN) in Urlabari Municipality, Morang, Koshi Province, Nepal. Open to interested eligible applicants from all nine wards, the programme bridges foundational AI understanding with practical, guided digital solution building.",
    whyAiTitle: "Why AI Skills Matter",
    whyAiSubtitle:
      "AI literacy is rapidly becoming an essential foundation for creativity, critical thinking, and practical problem-solving.",
    whyAiItems: [
      {
        title: "Creativity & Problem-Solving",
        description:
          "Learn to frame real-world challenges clearly and use AI systems as structured thinking partners rather than passive shortcuts.",
      },
      {
        title: "Critical Thinking & Responsibility",
        description:
          "Understand how modern AI works, how to evaluate outputs critically, and how to practice ethical and responsible AI usage.",
      },
      {
        title: "From Consumer to Builder",
        description:
          "Move beyond casual chatting to turning practical ideas into functional digital concepts and micro-tools.",
      },
    ],
    usingVsBuildingTitle: "Using AI vs. Building with AI",
    usingAiTitle: "Using AI",
    usingAiBody:
      "Communicating effectively with AI tools for research, structured productivity, learning, and everyday problem-solving.",
    buildingAiTitle: "Building with AI",
    buildingAiBody:
      "Translating ideas into digital solution concepts, developing a micro-tools website, and refining creations for real presentation.",
    objectivesTitle: "Programme Objectives",
    objectives: [
      "Build foundational AI understanding across all nine wards of Urlabari Municipality.",
      "Develop professional prompt engineering, research, and productivity habits.",
      "Embed responsible and ethical AI usage as a core learning principle.",
      "Guide participants from ideas to building a practical micro-tools website.",
      "Provide selected participants an opportunity to showcase projects at the formal closing programme.",
    ],
    trainingTitle: "Two-Day Learning Journey",
    trainingSubtitle:
      "A clear, structured progression from understanding AI foundations on Day 1 to building practical digital solutions on Day 2.",
    day1Badge: "Day 1",
    day1Title: "Understand AI. Learn to Think with AI.",
    day1Items: [
      "Introduction to artificial intelligence",
      "Generative AI and modern AI tools",
      "Professional prompt engineering",
      "AI-assisted research and productivity",
      "Practical problem-solving",
      "Responsible and ethical AI usage",
    ],
    day1OutcomeLabel: "Expected Outcome",
    day1Outcome:
      "Participants develop foundational AI understanding and practical skills for communicating with and using AI systems.",
    day2Badge: "Day 2",
    day2Title: "Build with AI. Turn Ideas into Solutions.",
    day2Items: [
      "Identifying practical problems and opportunities",
      "Converting ideas into digital solution concepts",
      "AI-assisted website and tool creation",
      "Developing a micro-tools website",
      "Reviewing and improving digital creations",
      "Preparing projects for presentation",
    ],
    day2OutcomeLabel: "Expected Outcome",
    day2Outcome:
      "Participants experience how an idea can be developed into a practical digital creation using AI assistance.",
    closingShowcaseTitle: "Formal Closing Programme Showcase",
    closingShowcaseBody:
      "Selected participants will have an opportunity to showcase their projects during the formal closing programme.",
    methodologyTitle: "Training Methodology",
    methodologySubtitle:
      "Designed for accessibility and collective municipal learning—no personal laptop or device is required during physical sessions.",
    methodologyCards: [
      {
        title: "Trainer-Led Projector Demonstrations",
        description:
          "Live, step-by-step demonstrations projected clearly for all participants to follow together.",
      },
      {
        title: "Collective Learning Environment",
        description:
          "Collaborative classroom engagement where participants observe, ask questions, and learn together.",
      },
      {
        title: "Guided Practical Demonstrations",
        description:
          "Structured walkthroughs showing how prompts, workflows, and micro-tools are designed and refined.",
      },
      {
        title: "No Individual Devices Required",
        description:
          "Participants do not need to bring personal laptops or devices to attend the physical training.",
      },
    ],
    learnTitle: "What Participants Will Learn",
    learnItems: [
      "Foundational AI concepts and how generative AI tools operate",
      "Professional prompt engineering and AI-assisted research",
      "Turning practical problems into micro-tools website concepts",
      "Responsible, ethical, and critical evaluation of AI outputs",
    ],
    participationTitle: "Physical & Online Participation Pathways",
    physicalCardTitle: "Physical Training Cohort (Up to 50 Participants)",
    physicalCardBody:
      "Up to 50 applicants will be selected by programme administrators for the in-person two-day training in Urlabari Municipality.",
    onlineCardTitle: "Online Training Pathway (Administrator-Reviewed)",
    onlineCardBody:
      "Other eligible applicants who are not selected for physical training may be considered by administrators for subsequent live online training sessions. Online assignment is administrator-controlled and not automatic.",
    processTitle: "Application & Selection Process",
    processSteps: [
      {
        step: "01",
        title: "Submit Online Application",
        description:
          "Complete the registration form at /apply with your ward, background, and motivation statement.",
      },
      {
        step: "02",
        title: "Receive Reference Number",
        description:
          "Get a unique OSN-2026-XXXXXX reference number to track your status anytime.",
      },
      {
        step: "03",
        title: "Administrator Review",
        description:
          "Open Skill Nepal administrators review applications carefully across all nine wards.",
      },
      {
        step: "04",
        title: "Pathway Assignment",
        description:
          "Up to 50 candidates are selected for physical training; other eligible applicants may be considered for online sessions.",
      },
    ],
    whoShouldTitle: "Who Should Participate",
    whoShouldSubtitle:
      "Open to interested eligible applicants from all nine wards of Urlabari Municipality—not restricted to any single grade level.",
    whoShouldItems: [
      "Students and learners across schools, colleges, and higher education",
      "Youth and aspiring builders curious about creating digital micro-tools",
      "Educators and community members seeking practical, responsible AI literacy",
      "Eligible residents from Wards 1 through 9 of Urlabari Municipality",
    ],
    wardsTitle: "Municipality-Wide Coverage: Wards 1–9",
    wardsSubtitle:
      "Interested eligible applicants from all nine wards of Urlabari Municipality are encouraged to apply.",
    aboutTitle: "About Open Skill Nepal (OSN)",
    aboutBody:
      "Open Skill Nepal (OSN) is committed to expanding accessible, practical digital and AI education across Nepal. In Urlabari Municipality, Morang, Koshi Province, OSN delivers structured public training that empowers learners to think critically and build responsibly with AI.",
    faqTitle: "Frequently Asked Questions",
    faqs: [
      {
        q: "Do I need to bring my own laptop or device to physical training?",
        a: "No. Delivery is based on trainer-led projector demonstrations, collective learning, and guided practical demonstrations. Individual participant devices are not required during physical training.",
      },
      {
        q: "Is the programme limited to Grades 8–10?",
        a: "No. The programme is open to interested eligible applicants from all nine wards of Urlabari Municipality.",
      },
      {
        q: "How many seats are available for physical training?",
        a: "Up to 50 applicants will be selected for the physical training programme by authorized programme administrators.",
      },
      {
        q: "If I am not selected for physical training, am I automatically placed online?",
        a: "No. Online assignment is administrator-controlled. Other eligible applicants not selected for physical training may be considered by administrators for subsequent live online training sessions.",
      },
      {
        q: "Can applicants under 18 years apply?",
        a: "Yes. Applicants under 18 years of age may apply by providing guardian contact details and guardian consent on the application form.",
      },
    ],
    contactTitle: "Programme Details & Support",
    contactSubtitle:
      "Schedule, venue, and official updates are managed centrally through programme administration.",
    datesLabel: "Programme Dates",
    venueLabel: "Venue",
    feeLabel: "Participation Fee",
    eligibilityLabel: "Eligibility",
    emailLabel: "Support Email",
    phoneLabel: "Support Phone",
    finalCtaTitle: "Ready to Build the Future with AI?",
    finalCtaBody:
      "Submit your application for OSN Future Ready Programme 2026 in Urlabari Municipality or check the status of an existing application.",
  },
  apply: {
    title: "Participant Application Form",
    subtitle:
      "Apply for the OSN Future Ready Programme 2026 in Urlabari Municipality.",
    closedTitle: "Applications Currently Closed",
    closedBody:
      "The application window is not currently open. Please check back later or contact Open Skill Nepal for updates.",
    personalSection: "1. Applicant Information",
    fullNameLabel: "Full Name",
    dobLabel: "Date of Birth",
    mobileLabel: "Mobile Number (10-digit Nepal)",
    mobileHint: "Used to prevent duplicates and verify your application status.",
    emailLabel: "Email Address",
    citizenshipNumberLabel: "Citizenship Number",
    fatherNameLabel: "Father's Name",
    motherNameLabel: "Mother's Name",
    grandfatherNameLabel: "Grandfather's Name",
    locationSection: "2. Residential Ward & Municipality",
    wardLabel: "Residential Ward (1–9)",
    wardPlaceholder: "Select your ward",
    municipalityLabel: "Municipality",
    backgroundSection: "3. Education, AI Experience & Motivation",
    institutionLabel: "School, College, or Organization",
    qualificationLabel: "Highest Qualification",
    qualificationPlaceholder: "Select highest qualification",
    qualificationOptions: {
      SEE: "SEE (Class 10)",
      PLUS_TWO: "+2 / Higher Secondary",
      DIPLOMA: "Diploma",
      BACHELOR: "Bachelor's Degree",
      MASTER: "Master's Degree",
      PHD: "PhD / Doctorate",
      OTHER: "Other",
    },
    statusLabel: "Current Educational or Professional Status",
    statusPlaceholder: "e.g., Grade 11 Student, Bachelor's Student, Teacher",
    aiExperienceLabel: "Previous Experience with AI",
    aiDetailsLabel: "Briefly describe any AI tools you have used",
    pathwayLabel: "Preferred Participation Pathway",
    pathwayAny: "No preference (Physical or Online)",
    pathwayPhysical: "Physical Training (Urlabari)",
    pathwayOnline: "Online Training Pathway",
    motivationLabel: "Motivation for Joining the Programme",
    motivationHint: "Minimum 20 characters. Share what you hope to learn and build.",
    guardianSection: "4. Guardian Contact & Consent (Required for Under 18)",
    guardianNotice:
      "Because you are under 18 years of age, guardian contact information and consent are mandatory.",
    guardianNameLabel: "Guardian Full Name",
    guardianPhoneLabel: "Guardian Mobile Number",
    guardianConsentLabel:
      "I confirm that my parent or legal guardian has reviewed and consents to my participation in the OSN Future Ready Programme 2026.",
    privacyAck:
      "By submitting this form, you agree to the collection and processing of your information as described in our Privacy Policy.",
    submitButton: "Submit Application",
    submittingButton: "Submitting Application...",
    successTitle: "Application Submitted Successfully",
    successBody:
      "Your application for OSN Future Ready Programme 2026 has been recorded.",
    referenceLabel: "Your Application Reference Number",
    keepReferenceNote:
      "Save this reference number along with your registered mobile number to check your application status anytime.",
    trackButton: "Check Application Status",
    submitAnother: "Return to Home",
    aiLevels: {
      NONE: "No prior experience",
      BEGINNER: "Beginner (tried basic chat/tools)",
      INTERMEDIATE: "Intermediate (regular user)",
      ADVANCED: "Advanced (built workflows/projects)",
    },
  },
  status: {
    title: "Check Application Status",
    subtitle:
      "Enter your Application Reference Number and Registered Mobile Number to view your current status.",
    referenceLabel: "Application Reference Number",
    referencePlaceholder: "e.g., OSN-2026-AB12CD",
    mobileLabel: "Registered Mobile Number",
    mobilePlaceholder: "e.g., 98XXXXXXXX",
    submitButton: "View Status",
    checkingButton: "Checking...",
    applicantLabel: "Applicant",
    wardLabel: "Ward",
    submittedLabel: "Submitted On",
    timelineTitle: "Status History",
    statusLabels: {
      SUBMITTED: "Submitted",
      UNDER_REVIEW: "Under Review",
      SHORTLISTED: "Shortlisted",
      SELECTED_PHYSICAL: "Selected — Physical Training",
      SELECTED_ONLINE: "Selected — Online Training",
      WAITLISTED: "Waitlisted",
      NOT_SELECTED: "Not Selected",
      WITHDRAWN: "Withdrawn",
    },
    statusDescriptions: {
      SUBMITTED:
        "Your application has been received and is awaiting initial review.",
      UNDER_REVIEW:
        "Administrators are currently reviewing your application.",
      SHORTLISTED:
        "Your application has been shortlisted for final selection review.",
      SELECTED_PHYSICAL:
        "Congratulations! You have been selected for the 50-seat Physical Training Cohort.",
      SELECTED_ONLINE:
        "You have been assigned to the OSN Online Training Pathway.",
      WAITLISTED:
        "You are currently on the waitlist. You will be notified if a seat becomes available.",
      NOT_SELECTED:
        "Thank you for applying. Your application was not selected for this cohort.",
      WITHDRAWN: "This application has been marked as withdrawn.",
    },
  },
  privacy: {
    title: "Privacy & Data Protection Policy",
    subtitle:
      "How Open Skill Nepal Pvt. Ltd. collects, protects, and uses applicant information for OSN Future Ready Programme 2026.",
    sections: [
      {
        title: "1. Information We Collect",
        body: "We collect only the information necessary to administer the programme: full name, date of birth, mobile number, optional email address, residential ward (1–9), municipality, educational or professional status, optional institution name, AI experience level, motivation statement, and—for applicants under 18 years—guardian name, phone number, and consent confirmation. We do not collect gender.",
      },
      {
        title: "2. Purpose of Collection",
        body: "Information is used exclusively to review applications, manage cohort capacity (up to 50 physical participants and approved online participants), communicate programme updates, and generate anonymized municipal ward participation summaries.",
      },
      {
        title: "3. Minor Applicants & Guardian Consent",
        body: "Applicants under 18 years of age must provide guardian contact details and explicit guardian consent before their application can be submitted.",
      },
      {
        title: "4. Data Access & Protection",
        body: "Applications are stored in a secured PostgreSQL database. Public users cannot browse or access other applicants' records. Administrative access is restricted to authorized Open Skill Nepal personnel via authenticated, role-based access controls and audit logging.",
      },
      {
        title: "5. Data Retention",
        body: "Application records are retained only for the duration of the 2026 programme cycle, follow-up training pathways, and required institutional reporting, after which personal identifiers are securely purged or anonymized.",
      },
    ],
    contactTitle: "6. Privacy Requests & Contact",
  },
  footer: {
    organizedBy: "Organized by Open Skill Nepal Pvt. Ltd.",
    partner: "Municipal Partner: Urlabari Municipality, Morang",
    rights: "© 2026 Open Skill Nepal Pvt. Ltd. All rights reserved.",
    privacyLink: "Privacy & Data Protection",
  },
};
