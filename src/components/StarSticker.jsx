const STAR_PATH =
  "M12 1l3 8 8 .5-6.3 5.2L18.8 23 12 18.4 5.2 23l2.1-8.3L1 9.5 9 9z";

const STAR_COLORS = {
  paper: "oklch(0.99 0.01 70)",
  gold: "oklch(0.78 0.14 80)",
};

export default function StarSticker({
  top,
  left,
  size = 24,
  rotate = 0,
  color = "paper",
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="star-sticker pointer-events-none absolute"
      style={{
        top,
        left,
        width: size,
        height: size,
        transform: `rotate(${rotate}deg)`,
        fill: STAR_COLORS[color] || STAR_COLORS.paper,
      }}
    >
      <path d={STAR_PATH} />
    </svg>
  );
}
