import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../../utils/api";
import { refreshSite } from "../../hooks/useSite";

// SuperAdmin: edit everything the public website shows (contact details,
// social links, programs, faculty, tuition...). The structured blocks have
// simple fields; the long lists are edited as JSON and checked by the server.
const BLOCKS = [
  { key: "contact", title: "Contact details", help: "One entry per line.", kind: "contact" },
  { key: "social", title: "Social media links", help: "Only links you add here are shown.", kind: "social" },
  { key: "footer", title: "Footer", kind: "footer" },
  { key: "stats", title: "About page: statistics", kind: "json" },
  { key: "leadership", title: "About page: leadership team", kind: "json" },
  { key: "testimonials", title: "About page: testimonials", kind: "json" },
  { key: "homePrograms", title: "Academy home: programs", kind: "json" },
  { key: "homeTestimonials", title: "Academy home: testimonials", kind: "json" },
  { key: "programs", title: "Specializations page: programs", kind: "json" },
  { key: "specializations", title: "Specializations page: specializations", kind: "json" },
  { key: "faculty", title: "Specializations page: faculty", kind: "json" },
  { key: "partners", title: "Specializations page: clinical partners", kind: "json" },
  { key: "admissionRequirements", title: "Admissions: requirements and deadlines", kind: "json" },
  { key: "tuition", title: "Admissions: tuition and fees (set currency here)", kind: "json" },
  { key: "financialAid", title: "Admissions: financial aid", kind: "json" },
  { key: "accommodation", title: "Admissions: accommodation and meals", kind: "json" },
];
const SOCIAL = ["Facebook", "Twitter", "LinkedIn", "Instagram", "YouTube"];
const input = "w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900";
const lines = (v) => (v || []).join("\n");
const toLines = (t) => t.split("\n").map((x) => x.trim()).filter(Boolean);

function Block({ block, value, onSaved }) {
  const [draft, setDraft] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (value === undefined) return;
    if (block.kind === "contact") setDraft({ address: lines(value.address), phones: lines(value.phones), emails: lines(value.emails), hours: lines(value.hours) });
    else if (block.kind === "social") setDraft(Object.fromEntries(SOCIAL.map((n) => [n, (value.find((s) => s.name === n) || {}).url || ""])));
    else if (block.kind === "footer") setDraft({ tagline: value.tagline || "", accreditation: value.accreditation || "", rcNumber: value.rcNumber || "" });
    else setDraft(JSON.stringify(value, null, 2));
  }, [value, block.kind]);

  const save = async () => {
    setMsg(null);
    let data;
    try {
      if (block.kind === "contact") data = { address: toLines(draft.address), phones: toLines(draft.phones), emails: toLines(draft.emails), hours: toLines(draft.hours) };
      else if (block.kind === "social") data = SOCIAL.filter((n) => draft[n].trim()).map((n) => ({ name: n, url: draft[n].trim() }));
      else if (block.kind === "footer") data = draft;
      else data = JSON.parse(draft);
    } catch {
      return setMsg({ ok: false, text: "That is not valid JSON. Check commas and quotes." });
    }
    setBusy(true);
    try {
      await api.put(`/site/${block.key}`, { data });
      setMsg({ ok: true, text: "Saved. The website now shows this." });
      onSaved();
    } catch (e) {
      setMsg({ ok: false, text: errorMessage(e, "Could not save") });
    } finally {
      setBusy(false);
    }
  };

  if (draft === null) return <p className="text-sm text-gray-500">Loading…</p>;
  return (
    <div className="space-y-3">
      {block.help && <p className="text-sm text-gray-500">{block.help}</p>}
      {block.kind === "contact" &&
        [["address", "Address"], ["phones", "Phone numbers"], ["emails", "Email addresses"], ["hours", "Office hours"]].map(([k, label]) => (
          <label key={k} className="block text-sm font-medium text-gray-700">{label}
            <textarea rows={3} className={`${input} mt-1`} value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
          </label>
        ))}
      {block.kind === "social" &&
        SOCIAL.map((n) => (
          <label key={n} className="block text-sm font-medium text-gray-700">{n}
            <input className={`${input} mt-1`} placeholder="https://…" value={draft[n]} onChange={(e) => setDraft({ ...draft, [n]: e.target.value })} />
          </label>
        ))}
      {block.kind === "footer" &&
        [["tagline", "Tagline"], ["accreditation", "Accreditation statement (leave empty to hide)"], ["rcNumber", "RC number"]].map(([k, label]) => (
          <label key={k} className="block text-sm font-medium text-gray-700">{label}
            <input className={`${input} mt-1`} value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
          </label>
        ))}
      {block.kind === "json" && <textarea rows={16} spellCheck={false} className={`${input} font-mono text-xs`} value={draft} onChange={(e) => setDraft(e.target.value)} />}
      {msg && <p role="status" className={`text-sm ${msg.ok ? "text-green-700" : "text-red-700"}`}>{msg.text}</p>}
      <button onClick={save} disabled={busy} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium disabled:opacity-50">{busy ? "Saving…" : "Save"}</button>
    </div>
  );
}

export default function SiteContent() {
  const [content, setContent] = useState(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState("contact");

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/site");
      setContent(data.content || {});
    } catch (e) {
      setError(errorMessage(e, "Could not load the site content"));
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link to="/academy/admin/admission" className="text-sm text-blue-600">← Back to dashboard</Link>
        <h1 className="text-3xl font-bold text-gray-900 mt-3">Website content</h1>
        <p className="text-gray-600 mb-6">Everything the public website shows comes from here. Changes appear within about a minute.</p>
        {error && <p role="alert" className="p-3 rounded-lg bg-red-50 text-red-700 text-sm mb-4">{error}</p>}
        <div className="space-y-3">
          {BLOCKS.map((b) => (
            <section key={b.key} className="bg-white rounded-xl border border-gray-200">
              <button className="w-full text-left px-5 py-4 font-semibold text-gray-900 flex justify-between" onClick={() => setOpen(open === b.key ? null : b.key)} aria-expanded={open === b.key}>
                {b.title}<span className="text-gray-400">{open === b.key ? "−" : "+"}</span>
              </button>
              {open === b.key && (
                <div className="px-5 pb-5">
                  <Block block={b} value={content ? content[b.key] : undefined} onSaved={() => { refreshSite(); load(); }} />
                </div>
              )}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
