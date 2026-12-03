import { usePortfolio } from "../context/PortfolioContext";
import Reveal from "./Reveal";

export default function TableOfContents() {
  const { settings } = usePortfolio();
  const tocItems = [
    { number: "01", label: settings.tocAboutLabel || "about", href: "#about" },
    {
      number: "02",
      label: settings.tocSkillsLabel || "skills",
      href: "#skills",
    },
    {
      number: "03",
      label: settings.tocEducationLabel || "education",
      href: "#experience",
    },
    {
      number: "04",
      label: settings.tocProjectsLabel || "ai projects",
      href: "#projects",
    },
    {
      number: "05",
      label: settings.tocContactLabel || "contact",
      href: "#contact",
    },
  ];
  const intro =
    settings.tocIntro ||
    "My work and learning, laid out like a scrapbook — scroll through, or jump straight to the page you're after.";
  const titleTop = settings.tocTitleTop || "table";
  const titleMiddle = settings.tocTitleMiddle || "of";
  const titleBottom = settings.tocTitleBottom || "contents";
  return (
    <section className="relative overflow-hidden bg-(--color-canvas) px-6 py-16 sm:py-24">
      <div className="mx-auto flex max-w-4xl flex-col gap-10 sm:flex-row sm:items-start sm:justify-between">
        <Reveal className="max-w-xs">
          <p className="font-marker text-4xl leading-[0.9] text-(--color-accent) sm:text-6xl">
            {titleTop}
            <br />
            {titleMiddle}
          </p>
          <p className="font-marker text-5xl leading-[0.9] text-(--color-ink) sm:text-7xl">
            {titleBottom}
          </p>
          <p className="mt-6 font-body text-sm leading-relaxed text-(--color-ink)/70">
            {intro}
          </p>
        </Reveal>

        <Reveal
          as="ol"
          className="flex flex-col gap-4 border-l-2 border-dashed border-(--color-accent)/30 pl-6"
        >
          {tocItems.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                className="group flex items-baseline gap-4 font-body text-lg text-(--color-ink) transition-colors hover:text-(--color-accent) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-accent)"
              >
                <span className="font-marker text-(--color-accent)">
                  {item.number}
                </span>
                <span className="border-b border-transparent group-hover:border-(--color-accent)">
                  {item.label}
                </span>
              </a>
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
