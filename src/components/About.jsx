import {
  BriefcaseBusiness,
  Camera,
  CodeXml,
  Globe,
  Link2,
  Mail,
  MessageCircle,
  Play,
  Users,
} from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext";
import { mediaUrl } from "../lib/api";
import Reveal from "./Reveal";
import StarSticker from "./StarSticker";
import Tape from "./Tape";

const starPositions = [
  { top: "10%", left: "8%", size: 28, rotate: -8, color: "paper" },
  { top: "82%", left: "90%", size: 34, rotate: 16, color: "gold" },
  { top: "14%", left: "92%", size: 22, rotate: 10, color: "paper" },
];

// lucide-react v1 removed brand marks, so platform links use close generic
// icons instead (the visible label still names the platform).
const socialIcons = {
  email: Mail,
  mail: Mail,
  linkedin: BriefcaseBusiness,
  github: CodeXml,
  instagram: Camera,
  twitter: MessageCircle,
  x: MessageCircle,
  youtube: Play,
  facebook: Users,
  website: Globe,
  portfolio: Globe,
  web: Globe,
};

function SocialIcon({ platform }) {
  const Icon = socialIcons[String(platform || "").toLowerCase()] || Link2;
  return <Icon aria-hidden="true" size={15} strokeWidth={1.8} />;
}

export default function About() {
  const { profile, socialLinks, settings } = usePortfolio();
  const image = mediaUrl(profile.aboutImage, "/img/about-photo.png");
  const caption =
    settings.aboutCaption ||
    `${String(profile.name).split(" ")[0].toLowerCase()}, ${new Date().getFullYear()}`;
  const sticker = settings.aboutStickerText || "learning • building • growing";
  const ctaLabel = settings.aboutCtaLabel || "VIEW WORK";

  return (
    <section
      id="about"
      className="corkboard grain relative overflow-hidden px-6 py-20 sm:py-28"
    >
      {starPositions.map((star, index) => (
        <StarSticker key={index} {...star} />
      ))}

      <div className="relative mx-auto flex max-w-4xl flex-col items-center gap-12 sm:flex-row sm:items-center sm:gap-16">
        <Reveal className="relative shrink-0">
          <div
            className="absolute -top-8 -right-8 hidden h-28 w-24 rotate-[10deg] items-center justify-center border-2 border-dashed border-(--color-paper)/50 bg-(--color-accent) p-2 sm:flex"
            aria-hidden="true"
          >
            <span className="font-marker rotate-[10deg] text-[11px] leading-tight text-(--color-paper)/80">
              {sticker}
            </span>
          </div>

          <div className="paper-note relative w-64 -rotate-3 rounded-sm p-3 sm:w-72">
            <Tape top="-14px" left="calc(50% - 45px)" rotate={-6} />
            <img
              alt={`Portrait of ${profile.name}`}
              className="aspect-[4/5] w-full rounded-sm object-cover"
              src={image}
              loading="lazy"
              decoding="async"
            />
            <p className="font-marker mt-2 text-center text-lg text-(--color-ink)">
              {caption}
            </p>
          </div>
        </Reveal>

        <Reveal className="text-center sm:text-left" delay={150}>
          <h2 className="font-marker text-5xl text-(--color-canvas) sm:text-7xl">
            {profile.aboutHeading || "about me"}
          </h2>

          {profile.intro ? (
            <p className="pf-about-intro">{profile.intro}</p>
          ) : null}

          <p className="mt-5 max-w-md font-body text-base leading-relaxed text-(--color-canvas)/85 sm:text-lg">
            {profile.aboutText}
          </p>

          {profile.aboutTags?.length ? (
            <div className="mt-6 flex flex-wrap justify-center gap-2 sm:justify-start">
              {profile.aboutTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-(--color-canvas)/30 px-3 py-1 font-body text-xs text-(--color-canvas)/85"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}

          {socialLinks?.length ? (
            <div className="pf-about-socials">
              {socialLinks.map((link) => {
                const external = /^https?:\/\//i.test(link.url);
                return (
                  <a
                    key={link.id || `${link.platform}-${link.url}`}
                    className="pf-about-social"
                    href={link.url}
                    target={external ? "_blank" : undefined}
                    rel={external ? "noreferrer" : undefined}
                  >
                    <SocialIcon platform={link.platform} />
                    <span>{link.label}</span>
                  </a>
                );
              })}
            </div>
          ) : null}

          <a
            href="#projects"
            className="mt-7 inline-block rounded-full bg-(--color-paper) px-7 py-3 font-display text-xs tracking-widest text-(--color-accent) transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-paper) focus-visible:ring-offset-2"
          >
            {ctaLabel} →
          </a>
        </Reveal>
      </div>
    </section>
  );
}
