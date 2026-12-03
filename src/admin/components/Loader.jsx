import { Loader2 } from "lucide-react";

export function PageLoader({ label = "Loading…" }) {
  return (
    <div className="adm-page-loader">
      <Loader2 className="adm-spin" size={22} />
      <span>{label}</span>
    </div>
  );
}

export function InlineSpinner({ label = "Saving…" }) {
  return (
    <span className="adm-inline-loading">
      <Loader2 className="adm-spin" size={15} />
      {label}
    </span>
  );
}
