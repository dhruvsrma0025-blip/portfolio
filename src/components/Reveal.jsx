import { useReveal } from "../hooks/useReveal";

export default function Reveal({
  as: Tag = "div",
  className = "",
  delay = 0,
  rotate = 0,
  style,
  children,
  ...rest
}) {
  const ref = useReveal();

  return (
    <Tag
      ref={ref}
      className={`reveal ${className}`.trim()}
      style={{
        "--reveal-delay": `${delay}ms`,
        "--reveal-rot": `${rotate}deg`,
        ...style,
      }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
