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
