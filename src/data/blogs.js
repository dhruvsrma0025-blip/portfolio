/**
 * Blog cards shown on the public `/blog` page.
 *
 * This is a standalone content file (not hard-coded in a component). Add your
 * own cards to `blogPosts`. Every field except `title` is optional.
 *
 * Card shape:
 * {
 *   slug:     string,            // URL id; /blog/<slug> detail page
 *   title:    string,            // required
 *   tagline:  string,            // short line under the title on the detail page
 *   excerpt:  string,            // short summary shown on the card
 *   image:    string,            // "/img/..." public path or absolute https URL
 *   imageAlt: string,            // alt text; defaults to `title`
 *   tag:      string,            // small badge, e.g. "Marketing", "Game Development"
 *   date:     string,            // display date, e.g. "2026-12-01"
 *   href:     string,            // link; internal "/blog/<slug>" uses React Router,
 *                                // external https opens in a new tab
 *
 *   // Detail-page fields (rendered on /blog/<slug>, same layout for every card):
 *   links:    Array<{label, href}>,  // e.g. game link + GitHub repo, shown at top
 *   goal:     string,                // what the goal was
 *   tool:     {name, details},       // which tool was used + tool details
 *   builtWith: Array<string>,        // tech stack
 *   whatIDid: Array<string>,         // steps taken
 *   difficulties: Array<{problem, solution}>,  // difficulties + solutions
 *   learned:  Array<string>,         // key takeaways
 *   screenshots: Array<{src, alt, caption}>,   // screenshot section
 *   pdfHref:  string,                // optional full-blog PDF link
 * }
 */

/** @type {Array<any>} */
export const blogPosts = [
  // 1. Real card — full details from `Snake_Game_Blog.pdf`
  {
    slug: "snake-game",
    title: "Snake Game",
    author: "Dhruv Sharma",
    tagline:
      "How I built a classic browser snake game using Google AI Studio.",
    // Short description shown on the card.
    excerpt:
      "Classic browser snake game built with Google AI Studio. No download or install.",
    image: "/img/snake-game.svg",
    imageAlt: "Snake Game placeholder image",
    tag: "Game Development",
    href: "/blog/snake-game",
    // Source file this card was built from.
    pdfHref: "/blogs/Snake_Game_Blog.pdf",

    // Links shown at the top of the detail page.
    links: [
      { label: "Play the game", href: "https://snake-game-3425.ai.studio/" },
      {
        label: "GitHub repo",
        href: "https://github.com/dhruvsrma0025-blip/snake-game",
      },
    ],

    goal:
      "I wanted to build the classic Snake game so that it runs directly in the browser, with no download or install. The idea was simple: the snake moves around the board, eats food to grow longer, avoids hitting the walls and its own body, and the player tries to beat their high score. It was also a chance to see how far I could go by building with AI tools.",

    tool: {
      name: "Google AI Studio",
      details:
        "Google AI Studio is a browser-based tool for building AI-powered apps with natural-language prompts — no local setup needed. You describe what you want, the tool generates the app code (here a plain HTML/CSS/JavaScript game), lets you iterate with follow-up prompts, preview the result in the browser, and publish it to a shareable link. This project was built end to end in Google AI Studio and published as a playable web game.",
    },

    builtWith: ["Google AI Studio", "HTML", "CSS", "JavaScript"],

    whatIDid: [
      "Wrote the game idea and rules clearly, then gave them as prompts in Google AI Studio.",
      "Built the core loop: a moving snake, food that appears at random spots, and a score that goes up on every bite.",
      "Added the growing body, game over on hitting the wall or itself, and a high score.",
      "Tested the game again and again, then improved the prompts and fixed what felt wrong.",
      "Made it work on mobile screens too, and published the game link.",
    ],

    difficulties: [
      {
        problem: "AI did not give the exact result from my first prompt.",
        solution:
          "I wrote smaller, clearer prompts and changed one thing at a time.",
      },
      {
        problem: "Snake speed felt too slow or too fast.",
        solution:
          "I played many rounds and tuned the speed so it feels fair and gets harder slowly.",
      },
      {
        problem:
          "Snake could turn back on itself and end the game by mistake.",
        solution:
          "I blocked the reverse direction so a quick key press cannot kill the snake.",
      },
      {
        problem: "Controls were awkward on a phone.",
        solution:
          "I tested on mobile and added swipe and touch controls with a better layout.",
      },
    ],

    learned: [
      "Clear prompts give much better results. Being specific saves time.",
      "A game needs a lot of testing. Small changes in speed or rules change how it feels.",
      "AI is a good helper, but I still need to understand the code and decide what is right.",
      "Always test on both desktop and mobile.",
    ],

    screenshots: [
      {
        src: "/img/snake-game.svg",
        alt: "Screenshot: Start screen of Snake Game",
        caption: "Start screen of Snake Game (placeholder image)",
      },
      {
        src: "/img/snake-game.svg",
        alt: "Screenshot: Gameplay",
        caption: "Gameplay: snake eating food and growing longer (placeholder image)",
      },
    ],
  },

  // Vishwas Sanitary Website — full content taken from `Vishwas_Sanitary_Website_Blog.pdf`.
  {
    slug: "vishwas-sanitary-website",
    title: "Vishwas Sanitary Website",
    author: "Dhruv Sharma",
    tagline:
      "How I built a business website for a local sanitary shop using an AI coding agent.",
    excerpt:
      "A clean, animated multi-page website for Vishwas Sanitary and Fancy Items, a local sanitary shop in Pundri, Kaithal. Built with React, Node.js and an AI coding agent.",
    image: "/img/project-1.png",
    imageAlt: "Vishwas Sanitary Website",
    tag: "Web Development",
    href: "/blog/vishwas-sanitary-website",
    // Source file this card was built from.
    pdfHref: "/blogs/Vishwas_Sanitary_Website_Blog.pdf",

    // Links shown at the top of the detail page: live website + GitHub repo.
    links: [
      { label: "Live Demo", href: "https://vishwas-sanitary-web.vercel.app/" },
      {
        label: "GitHub repo",
        href: "https://github.com/dhruvsrma0025-blip/vishwas-sanitary",
      },
    ],

    goal:
      "Vishwas Sanitary and Fancy Items is a shop on Pai Road, Pundri (Kaithal, Haryana) selling sanitary ware, bathroom fittings, taps, showers, pipes and fancy items. The shop had no online presence, so I wanted to build a clean, animated, multi-page website where customers can see the products, find the shop and call directly. It was also a chance to see how far I could go by building a real business project with AI tools.",

    tool: {
      name: "OpenCode (AI agent) in VS Code",
      details:
        "OpenCode is an AI coding agent you run inside VS Code. A detailed prompt is given to it and it builds the multi-page site; you iterate in smaller prompts, fix one page or section at a time, then push to GitHub and deploy on Vercel. Built with React and Node.js.",
    },

    builtWith: ["React", "Node.js", "OpenCode (AI agent) in VS Code", "Vercel"],

    whatIDid: [
      "Collected the shop details (name, location, contact numbers, product range) and planned the pages: Home, About Us, Gallery and Contact.",
      "Wrote a detailed prompt and gave it to the OpenCode agent inside VS Code to build the multi-page site with React and Node.js.",
      "Added smooth animations, a responsive layout and click-to-call buttons for both shop phone numbers.",
      'Added SEO details (title, description, keywords, social preview tags) so the shop can be found for searches like "sanitary shop in Pundri".',
      "Pushed the project to GitHub and deployed it live on Vercel.",
    ],

    difficulties: [
      {
        problem: "The AI did not build everything correctly from one big prompt.",
        solution: "I broke the work into smaller prompts and fixed one page or section at a time.",
      },
      {
        problem: "The website needed to look professional and match a sanitary business.",
        solution: "I chose a clean navy-blue theme, tested different layouts and refined the design step by step.",
      },
      {
        problem: "Layout broke on some phone screen sizes.",
        solution: "I tested on mobile and desktop and fixed spacing, images and the menu until it worked on both.",
      },
      {
        problem: "The site must be easy to find on Google.",
        solution: "I added proper titles, descriptions and keywords for the shop and the Pundri, Kaithal area.",
      },
    ],

    learned: [
      "Clear, specific prompts give much better results. Being specific saves time.",
      "A real business website needs planning first: pages, content and contact details should be ready before building.",
      "AI is a good helper, but I still need to understand the project and decide what is right.",
      "Always test on both desktop and mobile, and check the live link after deploying.",
    ],

    // The PDF's screenshot slots are empty placeholders; only use the existing
    // project image already in `public/img`.
    screenshots: [
      { src: "/img/project-1.png", alt: "Vishwas Sanitary Website", caption: "" },
    ],
  },

  // 2-6. Placeholder cards — same structure, fill in the details later.
  ...["Placeholder Card 1", "Placeholder Card 2", "Placeholder Card 3", "Placeholder Card 4", "Placeholder Card 5"].map(
    (title, index) => ({
      slug: `placeholder-card-${index + 1}`,
      title,
      tagline: "Coming soon — details will be added later.",
      excerpt: "Placeholder card. Content will be filled in later.",
      tag: "Game Development",
      href: `/blog/placeholder-card-${index + 1}`,
      links: [],
      goal: "To be filled in later.",
      tool: { name: "To be filled in later.", details: "" },
      builtWith: [],
      whatIDid: [],
      difficulties: [],
      learned: [],
      screenshots: [],
      placeholder: true,
    }),
  ),
];

export default blogPosts;
