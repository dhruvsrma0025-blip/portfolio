import { useMemo } from "react";
import { usePortfolio } from "../context/PortfolioContext";
import { mediaUrl } from "../lib/api";
import Reveal from "./Reveal";
import StarSticker from "./StarSticker";
import Tape from "./Tape";

const starPositions = [
  { top: "8%", left: "6%", size: 34, rotate: -12, color: "paper" },
  { top: "60%", left: "92%", size: 44, rotate: 18, color: "gold" },
  { top: "16%", left: "88%", size: 26, rotate: 8, color: "paper" },
  { top: "88%", left: "10%", size: 30, rotate: -20, color: "gold" },
  { top: "42%", left: "3%", size: 22, rotate: 14, color: "paper" },
];

const rotations = [-2, 2, -1.5, 1.5, -1, 1];

export default function Skills() {
  const { skills, settings } = usePortfolio();
  const kicker = settings.skillsKicker || "my abilities";
  const heading = settings.skillsHeading || "SKILLS";
  const image = mediaUrl(settings.skillsImage, "/img/skills-photo.png");

  const groups = useMemo(() => {
    const map = new Map();
    for (const skill of skills || []) {
      const category = skill.category || "Skills";
      if (!map.has(category)) map.set(category, []);
      map.get(category).push(skill);
    }
    return Array.from(map, ([category, items]) => ({ category, items }));
  }, [skills]);

  return (
    <section
      id="skills"
      className="corkboard grain relative overflow-hidden px-6 py-20 sm:py-28"
    >
      {starPositions.map((star, index) => (
        <StarSticker key={index} {...star} />
      ))}

      <Reveal className="relative mb-14 flex flex-col items-center gap-3">
        <p className="font-marker text-2xl text-(--color-canvas) sm:text-3xl">
          {kicker}
        </p>
        <h2
          className="font-pixel text-center text-2xl leading-relaxed text-(--color-paper) sm:text-4xl"
          style={{ textShadow: "oklch(0.17 0.02 30 / 0.65) 4px 4px 0px" }}
        >
          {heading}
        </h2>
      </Reveal>

      <div className="pf-skills-layout">
        {groups.map((group, index) => (
          <Reveal
            key={group.category}
            className="paper-note torn-bottom pf-skill-paper"
            rotate={rotations[index % rotations.length]}
            delay={index * 90}
          >
            <Tape
              top="-14px"
              left="calc(50% - 45px)"
              rotate={index % 2 === 0 ? -8 : 8}
            />
            <div className="pf-skill-paper-head">
              <h3 className="font-marker text-3xl text-(--color-accent)">
                {group.category}
              </h3>
              <span className="pf-skill-count">{group.items.length}</span>
            </div>
            <ul className="pf-skill-list">
              {group.items.map((skill) => (
                <li key={skill.id || skill.name} className="pf-skill-row">
                  <div className="pf-skill-meta">
                    <span>{skill.name}</span>
                    <span>{skill.level}%</span>
                  </div>
                  <div
                    className="pf-skill-track"
                    role="progressbar"
                    aria-label={`${skill.name} proficiency`}
                    aria-valuemin="0"
                    aria-valuemax="100"
                    aria-valuenow={skill.level}
                  >
                    <span
                      className="pf-skill-fill"
                      style={{ width: `${Math.max(0, Math.min(100, skill.level))}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>
        ))}

        {groups.length ? (
          <Reveal className="pf-skills-photo-wrap" delay={groups.length * 90}>
            <div className="relative rotate-2">
              <Tape top="-12px" left="calc(50% - 45px)" rotate={5} />
              <img
                alt="Skills workspace illustration"
                className="pf-skills-photo"
                src={image}
                loading="lazy"
                decoding="async"
              />
            </div>
          </Reveal>
        ) : null}
      </div>

      {!groups.length ? (
        <Reveal className="paper-note relative mx-auto mt-8 max-w-md rounded-sm p-8 text-center">
          <Tape top="-14px" left="calc(50% - 45px)" rotate={-4} />
          <p className="font-marker text-2xl text-(--color-accent)">
            skills coming soon
          </p>
          <p className="mt-2 font-body text-sm text-(--color-ink)/70">
            Add your first skill from the admin panel to see it here.
          </p>
        </Reveal>
      ) : null}
    </section>
  );
}
