import { usePortfolio } from "../context/PortfolioContext";

export default function Marquee() {
  const { settings } = usePortfolio();
  const items = Array.isArray(settings.marqueeItems)
    ? settings.marqueeItems.filter(Boolean)
    : [];

  if (!items.length) return null;

  const repeated = [...items, ...items];

  return (
    <div className="overflow-hidden bg-(--color-ink) py-4" aria-hidden="true">
      <div className="flex w-max animate-[marquee_28s_linear_infinite] gap-10 whitespace-nowrap">
        {repeated.map((item, index) => (
          <span
            key={`${item}-${index}`}
            className="font-display text-2xl tracking-wide text-(--color-canvas) sm:text-3xl"
          >
            {item} <span className="text-(--color-accent)">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}
