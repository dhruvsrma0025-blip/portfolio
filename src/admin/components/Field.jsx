export function Field({
  label,
  htmlFor,
  required = false,
  hint,
  error,
  className = "",
  children,
}) {
  return (
    <div className={`adm-field ${className}`.trim()}>
      {label ? (
        <label className="adm-label" htmlFor={htmlFor}>
          {label}
          {required ? <span className="adm-required">*</span> : null}
        </label>
      ) : null}
      {children}
      {hint && !error ? <p className="adm-help">{hint}</p> : null}
      {error ? <p className="adm-error">{error}</p> : null}
    </div>
  );
}

export function Switch({ checked, onChange, label, description, id }) {
  return (
    <label className="adm-switch-row" htmlFor={id}>
      <span className="adm-switch-copy">
        <span className="adm-switch-label">{label}</span>
        {description ? (
          <span className="adm-switch-description">{description}</span>
        ) : null}
      </span>
      <span className="adm-switch">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="adm-switch-track" aria-hidden="true" />
      </span>
    </label>
  );
}
