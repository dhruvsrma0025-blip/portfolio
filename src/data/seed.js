/**
 * Canonical starter content for the portfolio.
 *
 * This file is intentionally plain JavaScript (no import.meta.env, no JSX) so
 * it can be imported by both the React app and the Node server. The database
 * is seeded from this content the first time the server starts.
 */
export const seedPortfolio = {
  profile: {
    name: "Dhruv Sharma",
    role: "Digital Marketer & AI Web Builder",
    email: "dhruvmoudgil11@gmail.com",
    phone: "9996751886",
    siteUrl: "https://portfolio-sigma-steel-qa6yjn6whf.vercel.app",
    intro:
      "A quick-learning office professional moving into digital marketing and AI-powered web building — open to opportunities where I can grow.",
    aboutHeading: "about me",
    aboutText:
      "Motivated and quick-learning, with a background in Stenography and Office Management. I'm now building skills in Digital Marketing with AI, and I use AI tools to create websites and games. I'm looking for an opportunity where I can apply my office, computer and web-development skills — and grow with the organization.",
    aboutTags: [
      "Stenography",
      "Office Management",
      "Digital Marketing",
      "AI Web Building",
    ],
    heroImage: "/img/hero-dhruv.jpg",
    aboutImage: "/img/about-dhruv-2.jpg",
  },

  socialLinks: [
    {
      platform: "Email",
      label: "Email",
      url: "mailto:dhruvmoudgil11@gmail.com",
    },
    {
      platform: "Website",
      label: "Portfolio",
      url: "https://portfolio-website-9fa.app.orvisai.com",
    },
  ],

  skills: [
    // Office
    { name: "Stenography", category: "Office Skills", level: 90, sortOrder: 1 },
    {
      name: "Office Management",
      category: "Office Skills",
      level: 84,
      sortOrder: 2,
    },
    {
      name: "MS Office (Word, Excel, PowerPoint)",
      category: "Office Skills",
      level: 80,
      sortOrder: 3,
    },
    {
      name: "Computer fundamentals (O Level)",
      category: "Office Skills",
      level: 72,
      sortOrder: 4,
    },
    // Digital
    {
      name: "Digital Marketing basics",
      category: "Digital Skills",
      level: 76,
      sortOrder: 5,
    },
    {
      name: "Building websites with AI tools",
      category: "Digital Skills",
      level: 88,
      sortOrder: 6,
    },
    {
      name: "Making games with AI-assisted coding",
      category: "Digital Skills",
      level: 74,
      sortOrder: 7,
    },
    {
      name: "Quick learner",
      category: "Digital Skills",
      level: 92,
      sortOrder: 8,
    },
    {
      name: "Hindi & English",
      category: "Digital Skills",
      level: 86,
      sortOrder: 9,
    },
    // Tools
    { name: "Wd", category: "Tools", level: 82, sortOrder: 10 },
    { name: "Xl", category: "Tools", level: 78, sortOrder: 11 },
    { name: "Pp", category: "Tools", level: 74, sortOrder: 12 },
    { name: "AI", category: "Tools", level: 86, sortOrder: 13 },
    { name: "Web", category: "Tools", level: 80, sortOrder: 14 },
    { name: "SEO", category: "Tools", level: 68, sortOrder: 15 },
  ],

  education: [
    {
      institution: "NIELIT",
      degree: "O Level",
      startYear: "",
      endYear: "",
      status: "Pursuing",
      description:
        "Building a strong base in computer concepts, office tools and web basics.",
      sortOrder: 1,
    },
    {
      institution: "Professional course",
      degree: "Digital Marketing with AI",
      startYear: "",
      endYear: "",
      status: "Pursuing",
      description:
        "Learning digital marketing and how to use AI tools for content, websites and campaigns.",
      sortOrder: 2,
    },
    {
      institution: "CTI",
      degree: "Office Management",
      startYear: "",
      endYear: "",
      status: "Completed",
      description:
        "Trained in office management, MS Office and day-to-day administrative work.",
      sortOrder: 3,
    },
    {
      institution: "ITI",
      degree: "Stenography",
      startYear: "",
      endYear: "",
      status: "Completed",
      description:
        "Learned stenography and fast, accurate typing; also completed 10th and 12th.",
      sortOrder: 4,
    },
  ],

  projects: [
    {
      title: "Vishwas Sanitary Website",
      slug: "vishwas-sanitary-website",
      description:
        "A multipage shop website for a local sanitary business, built by directing AI tools.",
      image: "/img/project-1.png",
      tag: "Live site",
      technologies: ["AI Website", "Multipage", "Responsive"],
      githubUrl: "https://github.com/dhruvsrma0025-blip/vishwas-sanitary",
      liveUrl: "https://vishwas-sanitary-web.vercel.app/",
      featured: 1,
      sortOrder: 1,
    },
    {
      title: "Snake Game",
      slug: "snake-game",
      description:
        "A classic Snake game with score tracking, built with AI-assisted coding.",
      image: "/img/project-2.png",
      tag: "Play game",
      technologies: ["Game", "JavaScript", "AI-assisted"],
      githubUrl: "https://github.com/dhruvsrma0025-blip/snake-game",
      liveUrl: "https://snake-game-3425.ai.studio/",
      featured: 0,
      sortOrder: 2,
    },
  ],

  settings: {
    seoTitle: "Dhruv Sharma — Digital Marketer & AI Web Builder",
    seoDescription:
      "Portfolio of Dhruv Sharma: stenography, office management, digital marketing with AI, and websites and games built with AI tools.",
    theme: "crimson",
    contactKicker: "say hello",
    contactHeading: "LET'S WORK TOGETHER",
    contactText:
      "Open to jobs and internships in office work, digital marketing and web building. Call 9996751886 or send an email.",
    footerText: "© 2026 Dhruv Sharma — Hindi · English",
    marqueeItems: [
      "Stenography",
      "Office Management",
      "Digital Marketing",
      "AI Websites",
      "MS Office",
      "Web Building",
    ],
    projectQuoteText:
      "I build real websites and games by directing AI tools — a multipage shop website for a local business and a classic Snake game with score tracking.",
    projectQuoteAuthor: "Dhruv Sharma, on his AI projects",
    heroCtaLabel: "VIEW THE WORK",
    aboutCtaLabel: "VIEW WORK",
    aboutStickerText: "learning • building • growing",
    aboutCaption: "",
    tocTitleTop: "table",
    tocTitleMiddle: "of",
    tocTitleBottom: "contents",
    tocIntro:
      "My work and learning, laid out like a scrapbook — scroll through, or jump straight to the page you're after.",
    navAboutLabel: "About",
    navSkillsLabel: "Skills",
    navEducationLabel: "Education",
    navProjectsLabel: "Projects",
    navBlogLabel: "Blog",
    navContactLabel: "Contact",
    tocAboutLabel: "about",
    tocSkillsLabel: "skills",
    tocEducationLabel: "education",
    tocProjectsLabel: "ai projects",
    tocContactLabel: "contact",
    skillsKicker: "my abilities",
    skillsHeading: "SKILLS",
    educationHeading: "EXPERIENCE",
    projectsHeading: "ai projects",
    contactRibbonText: "the end",
    skillsImage: "/img/skills-photo.png",
    projectsImage: "/img/camera-mockup.png",
    projectGalleryImages: [
      "/img/project-3.png",
      "/img/skills-photo.png",
      "/img/camera-mockup.png",
    ],
    contactSuccessDelivered:
      "Thanks for reaching out. Your message has been sent — I'll get back to you soon.",
    contactSuccessSaved:
      "Your message is saved in my inbox — I'll get back to you soon.",
  },
};

export default seedPortfolio;
