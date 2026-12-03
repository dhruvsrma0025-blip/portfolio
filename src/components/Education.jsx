import { usePortfolio } from "../context/PortfolioContext";
import { formatYearRange } from "../lib/format";
import Reveal from "./Reveal";
import StarSticker from "./StarSticker";
import Tape from "./Tape";

const starPositions = [
  { top: "8%", left: "90%", size: 30, rotate: -10, color: "paper" },
  { top: "88%", left: "6%", size: 38, rotate: 14, color: "paper" },
  { top: "45%", left: "94%", size: 24, rotate: -6, color: "gold" },
  { top: "60%", left: "4%", size: 26, rotate: 20, color: "paper" },
];

export default function Education() {
  const { education, settings } = usePortfolio();
  const heading = settings.educationHeading || "EXPERIENCE";

  return (
    <section
      id="experience"
      className="corkboard grain relative overflow-hidden px-6 py-20 sm:py-28"
    >
      {starPositions.map((star, index) => (
        <StarSticker key={index} {...star} />
      ))}

      <Reveal
        as="h2"
        className="relative mb-14 text-center font-display text-5xl tracking-tight text-(--color-canvas) sm:text-7xl"
      >
        {heading}
      </Reveal>

      <div className="relative mx-auto flex max-w-3xl flex-col gap-14">
        {education.map((item, index) => {
          const years = formatYearRange(
            item.startYear,
            item.endYear,
            item.status,
          );
          return (
            <Reveal
              key={item.id || `${item.institution}-${item.degree}`}
              className={`paper-note torn-bottom relative w-full max-w-xl rounded-sm p-6 pb-10 sm:p-8 sm:pb-12 ${
                index % 2 === 0 ? "sm:mr-auto" : "sm:ml-auto"
              }`}
              rotate={index % 2 === 0 ? -2 : 2}
              delay={index * 120}
            >
              <Tape
                top="-14px"
                left="24px"
                rotate={index % 2 === 0 ? 4 : -4}
              />
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-2xl tracking-tight text-(--color-ink)">
                  {item.degree}
                </h3>
                <span className="font-marker text-xl text-(--color-accent)">
                  {item.status}
                </span>
              </div>
              <p className="mt-1 text-sm font-medium text-(--color-accent)">
                {item.institution}
                {years ? <span className="pf-education-years"> · {years}</span> : null}
              </p>
              {item.description ? (
                <p className="mt-3 text-sm leading-relaxed text-(--color-ink)/80">
                  {item.description}
                </p>
              ) : null}
            </Reveal>
          );
        })}

        {!education.length ? (
          <Reveal className="paper-note relative mx-auto w-full max-w-xl rounded-sm p-8 text-center">
            <Tape top="-14px" left="24px" rotate={4} />
            <p className="font-marker text-2xl text-(--color-accent)">
              education coming soon
            </p>
            <p className="mt-2 font-body text-sm text-(--color-ink)/70">
              Add your first education record from the admin panel.
            </p>
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}
