export default function Tape({
  top = "-14px",
  left = "calc(50% - 45px)",
  rotate = 0,
  style,
}) {
  return (
    <span
      aria-hidden="true"
      className="tape"
      style={{
        top,
        left,
        transform: `rotate(${rotate}deg)`,
        ...style,
      }}
    />
  );
}
