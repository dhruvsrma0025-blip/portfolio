import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../src/lib/api";

/** Build the Blog Agent input from current form state (Part 2 fields). */
export function agentPayload(form) {
  return {
    // Which blog this targets; server falls back to BLOG_ID env when absent.
    blogId: form.id ?? form.blogId ?? "",
    focusKeyword: form.focusKeyword || "",
    experienceNotes: (form.experienceNotes || []).filter(Boolean),
    targetReader: form.targetReader || "",
    language: form.language || "English",
    category: form.category || "",
    authorName: form.authorName || "",
    current: {
      title: form.title || "",
      slug: form.slug || "",
      metaTitle: form.metaTitle || "",
      metaDescription: form.metaDescription || "",
      excerpt: form.excerpt || "",
      tags: form.tags || [],
      content: form.content || "",
      imageAlt: form.imageAlt || "",
      faqs: form.faqs || [],
      category: form.category || "",
      focusKeyword: form.focusKeyword || "",
      experienceNotes: (form.experienceNotes || []).filter(Boolean),
      targetReader: form.targetReader || "",
      language: form.language || "English",
    },
  };
}

/**
 * Blog Agent hook. `form` = current editor state; `setForm` = React setter.
 * The agent only SUGGESTS; output is applied to the form, saved as Draft, and
 * never publishes. Nothing is written to the database by these calls.
 */
export function useBlogAgent(form, setForm) {
  const [configured, setConfigured] = useState(null); // null=unknown
  const [busy, setBusy] = useState(""); // which action is running
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [outline, setOutline] = useState([]); // approved-or-pending heading plan
  const [titleOptions, setTitleOptions] = useState([]);
  const [checkResult, setCheckResult] = useState(null);
  const formRef = useRef(form);
  formRef.current = form;

  useEffect(() => {
    let active = true;
    api.get("/admin/blogs/agent/status")
      .then((data) => { if (active) setConfigured(Boolean(data?.configured)); })
      .catch(() => { if (active) setConfigured(false); });
    return () => { active = false; };
  }, []);

  const apply = useCallback((patch) => {
    setForm((prev) => ({ ...prev, ...patch }));
  }, [setForm]);

  const run = useCallback(async (action, path, body, onDone) => {
    setBusy(action);
    setError("");
    setNotice("");
    try {
      const data = await api.post(path, body);
      onDone(data || {});
      return data;
    } catch (err) {
      setError(err.message || "Blog Agent failed.");
      return null;
    } finally {
      setBusy("");
    }
  }, []);

  const generateOutline = useCallback(async () => {
    const body = { ...agentPayload(formRef.current) };
    return run("outline", "/admin/blogs/agent/outline", body, (data) => {
      setOutline(Array.isArray(data.outline) ? data.outline : []);
      setNotice("Outline ready. Review and approve it, then Write Full Blog.");
    });
  }, [run]);

  const writeFullBlog = useCallback(async () => {
    const base = agentPayload(formRef.current);
    const body = { ...base, approvedOutline: outline, outline };
    return run("write", "/admin/blogs/agent/write", body, (data) => {
      const patch = {};
      for (const key of ["title", "slug", "metaTitle", "metaDescription", "excerpt", "imageAlt", "content"]) {
        if (typeof data[key] === "string" && data[key]) patch[key] = data[key];
      }
      if (Array.isArray(data.tags)) patch.tags = data.tags;
      if (Array.isArray(data.faqs)) patch.faqs = data.faqs;
      if (Array.isArray(data.internalLinks)) patch.internalLinks = data.internalLinks;
      if (Array.isArray(data.factsToCheck)) patch.factsToCheck = data.factsToCheck;
      if (data.category) patch.category = data.category;
      // Part 3B: anything AI writes is saved as Draft. AI never publishes.
      patch.status = "draft";
      patch.factsChecked = false;
      if (Array.isArray(data.titleOptions)) setTitleOptions(data.titleOptions);
      apply(patch);
      setNotice("Draft written. Check every field, verify Facts to Check, then tick Facts Checked. Saved as Draft — never auto-published.");
    });
  }, [apply, outline, run]);

  const fillSeo = useCallback(async () => {
    const body = agentPayload(formRef.current);
    return run("fill-seo", "/admin/blogs/agent/fill-seo", body, (data) => {
      const patch = {};
      for (const key of ["title", "slug", "metaTitle", "metaDescription", "excerpt", "imageAlt"]) {
        if (typeof data[key] === "string" && data[key]) patch[key] = data[key];
      }
      if (Array.isArray(data.tags)) patch.tags = data.tags;
      if (Array.isArray(data.faqs)) patch.faqs = data.faqs;
      if (Array.isArray(data.titleOptions)) setTitleOptions(data.titleOptions);
      apply(patch);
      setNotice("SEO fields filled. Review each one before saving.");
    });
  }, [apply, run]);

  const regenerate = useCallback(async (field) => {
    const body = { ...agentPayload(formRef.current), field };
    return run(`field:${field}`, "/admin/blogs/agent/field", body, (data) => {
      if (!("value" in data)) return;
      const map = {
        tags: "tags",
        faqs: "faqs",
        internalLinks: "internalLinks",
        factsToCheck: "factsToCheck",
      };
      const key = map[field] || field;
      if (field === "title") {
        apply({ title: data.value });
        if (Array.isArray(data.options)) setTitleOptions(data.options);
      } else {
        apply({ [key]: data.value });
      }
    });
  }, [apply, run]);

  const checkMyBlog = useCallback(async () => {
    const body = agentPayload(formRef.current);
    return run("check", "/admin/blogs/agent/check", body, (data) => {
      setCheckResult(data || null);
      // Merge AI-extracted facts into Facts to Check (unchecked).
      if (Array.isArray(data.factsToCheck) && data.factsToCheck.length) {
        const existing = (formRef.current.factsToCheck || []);
        const existingTexts = new Set(existing.map((f) => (typeof f === "string" ? f : f.text).toLowerCase()));
        const merged = [...existing];
        for (const fact of data.factsToCheck) {
          const text = fact?.text || "";
          if (text && !existingTexts.has(text.toLowerCase())) merged.push({ text, checked: false });
        }
        apply({ factsToCheck: merged });
      }
      setNotice("Check My Blog finished. Review issues and verify every fact.");
    });
  }, [apply, run]);

  const pickTitle = useCallback((title) => { apply({ title }); }, [apply]);

  return {
    configured,
    busy,
    error,
    notice,
    clearError: () => setError(""),
    outline,
    setOutline,
    titleOptions,
    pickTitle,
    generateOutline,
    writeFullBlog,
    fillSeo,
    regenerate,
    checkMyBlog,
    checkResult,
    clearCheck: () => setCheckResult(null),
  };
}
