import { useState } from "react";
import { Check, ListChecks, PenLine, Sparkles, Wand2, X, Loader2 } from "lucide-react";

/**
 * Blog Agent panel (Part 3 + "Buttons the AI agent should have").
 * Generate Outline → approve → Write Full Blog; Fill SEO Fields; Check My Blog.
 * Per-field Regenerate buttons live next to each field. AI output is always a
 * Draft; the agent never publishes.
 */
export default function BlogAgentPanel({ agent }) {
  const [approved, setApproved] = useState(false);

  if (!agent) return null;
  const busy = agent.busy;
  const disabled = !agent.configured || Boolean(busy);

  function updateOutlineItem(index, patch) {
    agent.setOutline((current) => current.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }
  function removeOutlineItem(index) {
    agent.setOutline((current) => current.filter((_, i) => i !== index));
    setApproved(false);
  }
  function addOutlineItem() {
    agent.setOutline((current) => [...current, { level: 2, text: "", note: "" }]);
    setApproved(false);
  }

  return (
    <section className="adm-blog-agent" aria-label="Blog Agent">
      <div className="adm-blog-agent-head">
        <span className="adm-summary-icon is-gold"><Sparkles size={18} /></span>
        <div>
          <h2>Blog Agent</h2>
          <p>AI helper. Writes drafts, never publishes. You check everything.</p>
        </div>
        <span className={`adm-badge ${agent.configured ? "adm-badge-success" : "adm-badge-neutral"}`}>
          {agent.configured === null ? "…" : agent.configured ? "AI ready" : "Manual mode"}
        </span>
      </div>

      {agent.configured === false ? (
        <p className="adm-help">
          AI is not configured on the server. Set <code>BLOG_AGENT_API_KEY</code> + <code>BLOG_AGENT_MODEL</code> (server-only env). Manual editing &amp; image upload work without it.
        </p>
      ) : null}

      <div className="adm-blog-agent-actions">
        <button type="button" className="adm-btn adm-btn-primary adm-btn-sm" onClick={agent.generateOutline} disabled={disabled}>
          {busy === "outline" ? <Loader2 className="adm-spin" size={14} /> : <ListChecks size={14} />}
          Generate Outline
        </button>
        <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={agent.writeFullBlog} disabled={disabled || (!approved && agent.outline.length === 0)} title={!approved && agent.outline.length ? "Approve the outline first" : undefined}>
          {busy === "write" ? <Loader2 className="adm-spin" size={14} /> : <PenLine size={14} />}
          Write Full Blog
        </button>
        <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={agent.fillSeo} disabled={disabled}>
          {busy === "fill-seo" ? <Loader2 className="adm-spin" size={14} /> : <Wand2 size={14} />}
          Fill SEO Fields
        </button>
        <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={agent.checkMyBlog} disabled={disabled}>
          {busy === "check" ? <Loader2 className="adm-spin" size={14} /> : <Check size={14} />}
          Check My Blog
        </button>
      </div>

      <p className="adm-help">Saved as Draft. Nothing is published automatically. Fill Focus Keyword + My Experience Notes first for best results.</p>

      {agent.error ? (
        <p className="adm-error" role="alert">
          {agent.error}
          <button type="button" className="adm-btn-icon" onClick={agent.clearError} aria-label="Dismiss"><X size={13} /></button>
        </p>
      ) : null}
      {agent.notice ? <p className="adm-help adm-blog-agent-notice" role="status">{agent.notice}</p> : null}

      {/* Title options (field 5: AI gives 3, you pick one) */}
      {agent.titleOptions.length ? (
        <div className="adm-blog-title-options">
          <span className="adm-label">Title options — pick one</span>
          <ul>
            {agent.titleOptions.map((option) => (
              <li key={option}>
                <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => agent.pickTitle(option)}>{option}</button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Outline first; approve; then write (field 15 + Part 5) */}
      {agent.outline.length ? (
        <div className="adm-blog-outline">
          <div className="adm-blog-outline-head">
            <span className="adm-label">Heading plan (outline)</span>
            <label className="adm-blog-approve">
              <input type="checkbox" checked={approved} onChange={(event) => setApproved(event.target.checked)} />
              I approve this outline
            </label>
          </div>
          <ol className="adm-blog-outline-list">
            {agent.outline.map((item, index) => (
              <li key={index} className={`is-h${item.level}`}>
                <select className="adm-input adm-input-sm" value={item.level} onChange={(event) => updateOutlineItem(index, { level: Number(event.target.value) })} aria-label="Heading level">
                  <option value={2}>H2</option>
                  <option value={3}>H3</option>
                </select>
                <input className="adm-input adm-input-sm" value={item.text} onChange={(event) => updateOutlineItem(index, { text: event.target.value })} placeholder="Heading text" />
                <button type="button" className="adm-btn-icon adm-btn-icon-danger" onClick={() => removeOutlineItem(index)} aria-label="Remove heading"><X size={13} /></button>
              </li>
            ))}
          </ol>
          <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={addOutlineItem}>+ Add heading</button>
        </div>
      ) : null}

      {/* Check My Blog results */}
      {agent.checkResult ? (
        <div className="adm-blog-check">
          <div className="adm-blog-outline-head">
            <span className="adm-label">Check My Blog</span>
            <button type="button" className="adm-btn-icon" onClick={agent.clearCheck} aria-label="Close"><X size={13} /></button>
          </div>
          {agent.checkResult.issues?.length ? (
            <ul className="adm-blog-check-issues">
              {agent.checkResult.issues.map((issue, index) => (
                <li key={index}>
                  {issue.field ? <strong>{issue.field}: </strong> : null}
                  {issue.problem}
                  {issue.suggestion ? <span className="adm-help"> → {issue.suggestion}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="adm-help">No AI issues found. Still verify every item in Facts to Check yourself.</p>
          )}
        </div>
      ) : null}
    </section>
  );
}
