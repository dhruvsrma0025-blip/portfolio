export default function EmptyState({
  icon: Icon,
  title,
  message,
  action,
  compact = false,
}) {
  return (
    <div className={`adm-empty ${compact ? "is-compact" : ""}`.trim()}>
      {Icon ? (
        <span className="adm-empty-icon">
          <Icon aria-hidden="true" size={compact ? 20 : 26} />
        </span>
      ) : null}
      <h3>{title}</h3>
      {message ? <p>{message}</p> : null}
      {action ? <div className="adm-empty-action">{action}</div> : null}
    </div>
  );
}
