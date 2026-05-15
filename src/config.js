export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  "https://uniarcb-production.up.railway.app";

export const DEFAULT_LANG = "english";

export const LANGUAGES = [
  "english",
  "Hindi",
  "Telugu",
  "Tamil",
  "Malayalam",
  "Kannada",
  "Marathi",
  "Bengali",
  "Gujarati",
  "Spanish",
  "French",
  "German",
  "Arabic",
  "Chinese",
  "Japanese",
  "Korean"
];

export const COUNTRIES = [
  "Global",
  "India",
  "USA",
  "UK",
  "China",
  "Canada",
  "Australia",
  "Germany",
  "France",
  "Japan",
  "Singapore",
  "UAE"
];

export const DEFAULT_CATEGORIES = [
  "top_stories",
  "technology",
  "business",
  "sports",
  "science",
  "health",
  "entertainment",
  "politics"
];

export const STUDENT_CATEGORIES = [
  "All Updates",
  "Scholarships & Internships",
  "Exams & Results",
  "Admissions & Courses",
  "Career & Jobs"
];

export const STUDENT_PROFILES = [
  "General",
  "High School",
  "Undergraduate",
  "Graduate",
  "Engineering",
  "Medical",
  "Business",
  "Government Exams"
];

export const DEFAULT_INTERESTS = [
  "Artificial Intelligence",
  "Blockchain",
  "OpenAI",
  "Bitcoin",
  "EV Market",
  "SpaceX",
  "Cybersecurity",
  "Climate Change",
  "Stock Market",
  "Semiconductors"
];

export const STUDENT_PORTALS = [
  {
    title: "DAAD Scholarships",
    subtitle: "Germany scholarship database",
    url: "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/"
  },
  {
    title: "Chevening",
    subtitle: "UK government scholarships",
    url: "https://www.chevening.org/scholarships/"
  },
  {
    title: "Fulbright",
    subtitle: "US exchange and research programs",
    url: "https://foreign.fulbrightonline.org/"
  },
  {
    title: "Erasmus Mundus",
    subtitle: "European joint masters programs",
    url: "https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters"
  },
  {
    title: "Internshala",
    subtitle: "India internship platform",
    url: "https://internshala.com/"
  },
  {
    title: "LinkedIn Internships",
    subtitle: "Global internship listings",
    url: "https://www.linkedin.com/jobs/internship-jobs/"
  }
];

export const FALLBACK_IMAGES = {
  business:
    "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1000&q=80",
  technology:
    "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1000&q=80",
  sports:
    "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1000&q=80",
  politics:
    "https://images.unsplash.com/photo-1529101091760-6149d4c46fa7?auto=format&fit=crop&w=1000&q=80",
  science:
    "https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1000&q=80",
  health:
    "https://images.unsplash.com/photo-1532938911079-1b06ac7ce40b?auto=format&fit=crop&w=1000&q=80",
  education:
    "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1000&q=80",
  world:
    "https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&w=1000&q=80",
  breaking:
    "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1000&q=80"
};
