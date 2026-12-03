import { seedPortfolio } from "./seed";

const env = import.meta.env || {};

const contactEmail = env.VITE_CONTACT_EMAIL || seedPortfolio.profile.email;
const contactPhone = env.VITE_CONTACT_PHONE || seedPortfolio.profile.phone;
const siteUrl = env.VITE_SITE_URL || seedPortfolio.profile.siteUrl;

/* -------------------------------------------------------------------------- */
/* Static content used by the current components                              */
/* -------------------------------------------------------------------------- */

export const profile = {
  name: "Dhruv Sharma",
  role: "Digital Marketer & AI Web Builder",
  email: contactEmail,
  phone: contactPhone,
  siteUrl,
};

export const navLinks = [
  { label: "About", href: "#about" },
  { label: "Skills", href: "#skills" },
  { label: "Education", href: "#experience" },
  { label: "Projects", href: "#projects" },
  { label: "Contact", href: "#contact" },
];

export const tocItems = [
  { number: "01", label: "about", href: "#about" },
  { number: "02", label: "skills", href: "#skills" },
  { number: "03", label: "education", href: "#experience" },
  { number: "04", label: "ai projects", href: "#projects" },
  { number: "05", label: "contact", href: "#contact" },
];

export const marqueeItems = [
  "Stenography",
  "Office Management",
  "Digital Marketing",
  "AI Websites",
  "MS Office",
  "Web Building",
];

export const about = {
  heading: "about me",
  text: "Motivated and quick-learning, with a background in Stenography and Office Management. I'm now building skills in Digital Marketing with AI, and I use AI tools to create websites and games. I'm looking for an opportunity where I can apply my office, computer and web-development skills — and grow with the organization.",
  tags: [
    "Stenography",
    "Office Management",
    "Digital Marketing",
    "AI Web Building",
  ],
};

export const skills = {
  office: [
    "Stenography",
    "Office Management",
    "MS Office (Word, Excel, PowerPoint)",
    "Computer fundamentals (O Level)",
  ],
  digital: [
    "Digital Marketing basics",
    "Building websites with AI tools",
    "Making games with AI-assisted coding",
    "Quick learner",
    "Hindi & English",
  ],
  tools: ["Wd", "Xl", "Pp", "AI", "Web", "SEO"],
};

export const education = [
  {
    title: "O Level (NIELIT)",
    status: "Pursuing",
    subtitle: "Computer fundamentals",
    description:
      "Building a strong base in computer concepts, office tools and web basics.",
  },
  {
    title: "Digital Marketing with AI",
    status: "Pursuing",
    subtitle: "Professional course",
    description:
      "Learning digital marketing and how to use AI tools for content, websites and campaigns.",
  },
  {
    title: "CTI — Office Management",
    status: "Completed",
    subtitle: "Completed",
    description:
      "Trained in office management, MS Office and day-to-day administrative work.",
  },
  {
    title: "ITI — Stenography",
    status: "Completed",
    subtitle: "Completed",
    description:
      "Learned stenography and fast, accurate typing; also completed 10th and 12th.",
  },
];

export const projects = [
  {
    title: "Vishwas Sanitary Website",
    tag: "Live site",
    image: "/img/project-1.png",
    href:
      env.VITE_PROJECT_URL || "https://vishwas-sanitary-web.vercel.app/",
  },
  {
    title: "Snake Game",
    tag: "Play game",
    image: "/img/project-2.png",
    href: env.VITE_GAME_URL || "https://snake-game-3425.ai.studio/",
  },
];

export const projectQuote = {
  text: "I build real websites and games by directing AI tools — a multipage shop website for a local business and a classic Snake game with score tracking.",
  author: "Dhruv Sharma, on his AI projects",
};

export const galleryImages = [
  "/img/project-1.png",
  "/img/skills-photo.png",
  "/img/project-2.png",
  "/img/camera-mockup.png",
  "/img/project-3.png",
  "/img/project-1.png",
];

export const contact = {
  kicker: "say hello",
  heading: "LET'S WORK TOGETHER",
  email: contactEmail,
  phone: contactPhone,
  text: `Open to jobs and internships in office work, digital marketing and web building. Call ${contactPhone} or send an email.`,
  footer: "© 2026 Dhruv Sharma — Hindi · English",
};

export const starPositions = {
  about: [
    { top: "10%", left: "8%", size: 28, rotate: -8, color: "paper" },
    { top: "82%", left: "90%", size: 34, rotate: 16, color: "gold" },
    { top: "14%", left: "92%", size: 22, rotate: 10, color: "paper" },
  ],
  skills: [
    { top: "8%", left: "6%", size: 34, rotate: -12, color: "paper" },
    { top: "60%", left: "92%", size: 44, rotate: 18, color: "gold" },
    { top: "16%", left: "88%", size: 26, rotate: 8, color: "paper" },
    { top: "88%", left: "10%", size: 30, rotate: -20, color: "gold" },
    { top: "42%", left: "3%", size: 22, rotate: 14, color: "paper" },
  ],
  education: [
    { top: "8%", left: "90%", size: 30, rotate: -10, color: "paper" },
    { top: "88%", left: "6%", size: 38, rotate: 14, color: "paper" },
    { top: "45%", left: "94%", size: 24, rotate: -6, color: "gold" },
    { top: "60%", left: "4%", size: 26, rotate: 20, color: "paper" },
  ],
  contact: [
    { top: "10%", left: "12%", size: 26, rotate: -10, color: "paper" },
    { top: "70%", left: "88%", size: 30, rotate: 16, color: "gold" },
    { top: "80%", left: "14%", size: 20, rotate: 8, color: "paper" },
  ],
};

/* -------------------------------------------------------------------------- */
/* Future dynamic data layer (backend integration in progress)                */
/* -------------------------------------------------------------------------- */

/**
 * Local fallback content for the planned `GET /api/portfolio` endpoint. Keeps
 * the public site fully usable if the API is temporarily down.
 */
export const fallbackPortfolio = {
  profile: {
    ...seedPortfolio.profile,
    email: contactEmail,
    phone: contactPhone,
    siteUrl,
  },
  socialLinks: seedPortfolio.socialLinks.map((link) =>
    link.platform === "Email" ? { ...link, url: `mailto:${contactEmail}` } : link,
  ),
  skills: seedPortfolio.skills,
  education: seedPortfolio.education,
  projects: seedPortfolio.projects.map((project) => {
    if (project.title === "Vishwas Sanitary Website" && env.VITE_PROJECT_URL) {
      return { ...project, liveUrl: env.VITE_PROJECT_URL };
    }
    if (project.title === "Snake Game" && env.VITE_GAME_URL) {
      return { ...project, liveUrl: env.VITE_GAME_URL };
    }
    return project;
  }),
  settings: {
    ...seedPortfolio.settings,
    contactText: seedPortfolio.settings.contactText.replace(
      seedPortfolio.profile.phone,
      contactPhone,
    ),
  },
};

export default fallbackPortfolio;
