import { useState } from "react";

export default function App() {
  const [companyRole, setCompanyRole] = useState("");
  const [jdText, setJdText] = useState("");
  const [resumeFile, setResumeFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);

    if (!resumeFile) {
      setError("Please select your Resume PDF first.");
      return;
    }

    const formData = new FormData();
    formData.append("resume", resumeFile);
    formData.append("companyRole", companyRole);
    formData.append("jdText", jdText);

    setLoading(true);
    try {
      const response = await fetch("/api/sessions/upload", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to upload session.");
      }
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900/70 p-8 shadow-2xl">
        <div className="mb-6">
          <span className="inline-block rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-400 border border-indigo-500/20">
            Phase 1 — Ingestion Layer
          </span>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
            RoleReady
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Upload your Resume PDF and Target Job Description to start an interview prep session.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Target Company &amp; Role
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Google — SDE-2 Backend"
              value={companyRole}
              onChange={(e) => setCompanyRole(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Resume (PDF only, max 5MB)
            </label>
            <input
              type="file"
              accept="application/pdf,.pdf"
              required
              onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
              className="block w-full text-sm text-slate-400 file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-600 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-indigo-500 cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Job Description (JD)
            </label>
            <textarea
              rows={5}
              required
              placeholder="Paste the target job description here..."
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Extracting & Saving..." : "Ingest Resume & Create Session"}
          </button>
        </form>

        {error && (
          <div className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {result && (
          <div className="mt-5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            <p className="font-semibold">Session Created Successfully</p>
            <p className="mt-1 font-mono text-xs">
              sessionId: {result.sessionId}
            </p>
            <p className="mt-1 text-xs text-emerald-300/80">
              Extracted {result.data?.resumeCharCount} chars across{" "}
              {result.data?.resumePages} page(s).
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
