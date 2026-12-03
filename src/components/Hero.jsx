import { usePortfolio } from "../context/PortfolioContext";
import { mediaUrl } from "../lib/api";

const thumbPositions = ["20% 15%", "35% 15%", "50% 15%", "65% 15%"];

export default function Hero() {
  const { profile, settings } = usePortfolio();
  const image = mediaUrl(profile.heroImage, "/img/hero-portrait.png");
  const ctaLabel = settings.heroCtaLabel || "VIEW THE WORK";

  return (
    <>
      <section
        id="top"
        className="film-strip relative overflow-hidden pt-24 pb-10 sm:pt-28"
      >
        <div className="relative mx-auto max-w-5xl px-6">
          <div className="relative mx-auto aspect-[2/3] w-full max-w-md overflow-hidden rounded-sm sm:max-w-xl">
            <img
              alt={`Portrait of ${profile.name}`}
              className="h-full w-full object-cover"
              src={image}
              fetchPriority="high"
              decoding="async"
            />
            <div
              className="absolute inset-x-0 bottom-0 h-2/5"
              aria-hidden="true"
              style={{
                background:
                  "linear-gradient(to top, oklch(0.17 0.02 30 / 0.92), transparent)",
              }}
            />
            <div className="absolute inset-0 flex flex-col items-center justify-end pb-7 text-center">
              <h1 className="font-display text-[13vw] leading-[0.85] tracking-tight text-(--color-canvas) sm:text-[6vw]">
                {profile.name.toUpperCase()}
              </h1>
              <p className="mt-3 font-body text-sm text-(--color-canvas) sm:text-base">
                {profile.role}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="film-strip relative flex flex-col items-center gap-6 px-6 py-10 sm:flex-row sm:justify-center sm:gap-4">
        <div className="flex gap-2">
          {thumbPositions.map((position, index) => (
            <div
              key={position}
              className="aspect-[2/3] w-14 overflow-hidden rounded-sm border-2 border-(--color-canvas)/40 sm:w-16"
            >
              <img
                alt={`Portrait of ${profile.name} — detail ${index + 1}`}
                className="h-full w-full object-cover"
                src={image}
                style={{ objectPosition: position }}
                loading="lazy"
                decoding="async"
              />
            </div>
          ))}
        </div>
        <a
          href="#projects"
          className="rounded-full bg-(--color-canvas) px-7 py-3 font-display text-xs tracking-widest text-(--color-accent) transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-canvas) focus-visible:ring-offset-2"
        >
          {ctaLabel} →
        </a>
      </div>
    </>
  );
}
