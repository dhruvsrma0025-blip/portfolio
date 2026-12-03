/**
 * Central, per-project rich details shown in the project details modal.
 *
 * Keyed by `slug`. These fields are merged (see `src/lib/projects.js`) onto the
 * projects coming from the API / `src/data/seed.js`. Empty fields are simply
 * hidden in the modal — nothing is invented. Only use images that already
 * exist in `public/`.
 *
 * Shape:
 * {
 *   slug, title, subtitle, shortDescription, image,
 *   techStack[], liveLink, liveLabel, githubLink,
 *   goal, whatIDid[], difficulties[{ problem, solution }], whatILearned[],
 *   screenshots[{ src, alt, caption } | string]
 * }
 */
export const projectDetails = {
  // Vishwas Sanitary Website — full content taken from `Vishwas_Sanitary_Website_Blog.pdf`.
  "vishwas-sanitary-website": {
    slug: "vishwas-sanitary-website",
    title: "Vishwas Sanitary Website",
    subtitle: "How I built a business website for a local sanitary shop using an AI coding agent",
    image: "/img/project-1.png",
    techStack: ["React", "Node.js", "OpenCode (AI agent) in VS Code", "Vercel"],
    liveLink: "https://vishwas-sanitary-web.vercel.app/",
    liveLabel: "Live Demo",
    githubLink: "https://github.com/dhruvsrma0025-blip/vishwas-sanitary",
    goal:
      "Vishwas Sanitary and Fancy Items is a shop on Pai Road, Pundri (Kaithal, Haryana) selling sanitary ware, bathroom fittings, taps, showers, pipes and fancy items. The shop had no online presence, so I wanted to build a clean, animated, multi-page website where customers can see the products, find the shop and call directly. It was also a chance to see how far I could go by building a real business project with AI tools.",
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
    whatILearned: [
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

  // Snake Game — full content taken from `Snake_Game_Blog.pdf`.
  "snake-game": {
    slug: "snake-game",
    title: "Snake Game",
    subtitle: "How I built a classic browser snake game using Google AI Studio",
    shortDescription:
      "A classic Snake game with score tracking, built with AI-assisted coding.",
    image: "/img/project-2.png",
    techStack: ["Google AI Studio", "HTML", "CSS", "JavaScript"],
    liveLink: "https://snake-game-3425.ai.studio/",
    liveLabel: "Play the game",
    githubLink: "https://github.com/dhruvsrma0025-blip/snake-game",
    goal:
      "I wanted to build the classic Snake game so that it runs directly in the browser, with no download or install. The idea was simple: the snake moves around the board, eats food to grow longer, avoids hitting the walls and its own body, and the player tries to beat their high score. It was also a chance to see how far I could go by building with AI tools.",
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
        solution: "I wrote smaller, clearer prompts and changed one thing at a time.",
      },
      {
        problem: "Snake speed felt too slow or too fast.",
        solution: "I played many rounds and tuned the speed so it feels fair and gets harder slowly.",
      },
      {
        problem: "Snake could turn back on itself and end the game by mistake.",
        solution: "I blocked the reverse direction so a quick key press cannot kill the snake.",
      },
      {
        problem: "Controls were awkward on a phone.",
        solution: "I tested on mobile and added swipe and touch controls with a better layout.",
      },
    ],
    whatILearned: [
      "Clear prompts give much better results. Being specific saves time.",
      "A game needs a lot of testing. Small changes in speed or rules change how it feels.",
      "AI is a good helper, but I still need to understand the code and decide what is right.",
      "Always test on both desktop and mobile.",
    ],
    // The PDF's screenshot slots are empty placeholders; only use the existing
    // project image already in `public/img`.
    screenshots: [
      { src: "/img/project-2.png", alt: "Snake Game", caption: "" },
    ],
  },
};

export default projectDetails;
