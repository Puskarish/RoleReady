import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  FolderGit2,
  Loader2,
  Sparkles,
  Target,
  UploadCloud,
  X,
} from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import {
  generateSessionQuestions,
  uploadResumeSession,
} from '../lib/api.js';

const MAX_PDF_BYTES = 5 * 1024 * 1024;
const CHARS_PER_TOKEN = 4;

const UPLOAD_STEPS = [
  'Uploading & verifying PDF signature...',
  'Extracting text & running token budget guardrail...',
  'Running Gap Analyst Agent (Gemini + Zod)...',
];

export default function NewInterviewPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [companyRole, setCompanyRole] = useState('');
  const [jdText, setJdText] = useState('');

  const [uploading, setUploading] = useState(false);
  const [uploadStepIdx, setUploadStepIdx] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);

  const [result, setResult] = useState(null);

  const estimatedJdTokens = useMemo(() => {
    const cleaned = jdText.replace(/\s+/g, ' ').trim();
    return cleaned ? Math.ceil(cleaned.length / CHARS_PER_TOKEN) : 0;
  }, [jdText]);

  function validateAndSetFile(candidate) {
    setError(null);
    if (!candidate) return;

    const isPdf =
      candidate.type === 'application/pdf' ||
      candidate.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please select a valid PDF file (.pdf).');
      return;
    }

    if (candidate.size > MAX_PDF_BYTES) {
      setError('Resume PDF exceeds the 5 MB size limit.');
      return;
    }

    setFile(candidate);
  }

  function handleDrop(event) {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    const dropped = event.dataTransfer?.files?.[0];
    validateAndSetFile(dropped);
  }

  async function handleAnalyzeSubmit(event) {
    event.preventDefault();
    setError(null);

    if (!file) {
      setError('Please upload your Resume PDF first.');
      return;
    }
    if (!companyRole.trim()) {
      setError('Please enter your target company and role.');
      return;
    }
    if (!jdText.trim()) {
      setError('Please paste the target Job Description.');
      return;
    }

    setUploading(true);
    setUploadStepIdx(0);

    // Lightweight progressive status text to improve perceived UX latency
    const timer1 = setTimeout(() => setUploadStepIdx(1), 900);
    const timer2 = setTimeout(() => setUploadStepIdx(2), 2000);

    try {
      const data = await uploadResumeSession({
        file,
        companyRole: companyRole.trim(),
        jdText: jdText.trim(),
      });
      setResult(data);
    } catch (err) {
      setError(err.message || 'Failed to analyze resume and JD.');
    } finally {
      clearTimeout(timer1);
      clearTimeout(timer2);
      setUploading(false);
    }
  }

  async function handleGenerateAndStart() {
    if (!result?.sessionId) return;
    setError(null);
    setGenerating(true);

    try {
      await generateSessionQuestions(result.sessionId);
      navigate(`/interview/${result.sessionId}`);
    } catch (err) {
      setError(err.message || 'Failed to generate interview questions.');
    } finally {
      setGenerating(false);
    }
  }

  function handleReset() {
    setResult(null);
    setError(null);
    setFile(null);
  }

  const skillGap = result?.skillGap || {};

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            {result ? 'Skill-Gap Report Ready' : 'Start a New Mock Interview'}
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            {result
              ? `Gap Analyst finished comparing your resume against ${result.companyRole}.`
              : 'Upload your resume PDF and paste the job description to get a personalized gap analysis.'}
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
            <p className="text-sm text-rose-200">{error}</p>
          </div>
        )}

        {!result ? (
          <form
            onSubmit={handleAnalyzeSubmit}
            className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-6 sm:p-8 space-y-6"
          >
            {/* PDF Drag-and-Drop Zone */}
            <div>
              <label className="block text-sm font-medium text-zinc-200 mb-2">
                Resume PDF
              </label>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => !uploading && fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
                  dragActive
                    ? 'border-indigo-400 bg-indigo-500/10'
                    : file
                      ? 'border-emerald-500/40 bg-emerald-500/5'
                      : 'border-zinc-700/80 bg-zinc-950/50 hover:border-zinc-600 hover:bg-zinc-900/70'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => validateAndSetFile(e.target.files?.[0])}
                />

                {file ? (
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                    <div className="h-11 w-11 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="text-center sm:text-left">
                      <p className="text-sm font-semibold text-white">
                        {file.name}
                      </p>
                      <p className="text-xs text-zinc-400">
                        {(file.size / 1024).toFixed(1)} KB · Ready for analysis
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFile(null);
                      }}
                      className="sm:ml-3 rounded-lg border border-zinc-700 p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800"
                      aria-label="Remove file"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="mx-auto h-12 w-12 rounded-2xl border border-zinc-800 bg-zinc-900 flex items-center justify-center text-indigo-400">
                      <UploadCloud className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-medium text-white">
                      Drop your resume PDF here, or{' '}
                      <span className="text-indigo-400 underline underline-offset-2">
                        browse
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Text-based PDF only · Max 5 MB · Up to 15 pages
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Target Company & Role */}
            <div>
              <label
                htmlFor="companyRole"
                className="block text-sm font-medium text-zinc-200 mb-2"
              >
                Target Company & Role
              </label>
              <input
                id="companyRole"
                type="text"
                value={companyRole}
                onChange={(e) => setCompanyRole(e.target.value)}
                placeholder="e.g., Razorpay — Backend Engineer (Node.js)"
                disabled={uploading}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950/70 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50"
              />
            </div>

            {/* JD Textarea */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="jdText"
                  className="block text-sm font-medium text-zinc-200"
                >
                  Job Description
                </label>
                <span className="text-xs text-zinc-500 tabular-nums">
                  ~{estimatedJdTokens} est. tokens
                </span>
              </div>
              <textarea
                id="jdText"
                rows={7}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Paste the full job description, required skills, and responsibilities..."
                disabled={uploading}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950/70 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-y disabled:opacity-50"
              />
            </div>

            {/* Progressive loading state */}
            {uploading && (
              <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-4 space-y-2">
                {UPLOAD_STEPS.map((label, idx) => (
                  <div
                    key={label}
                    className={`flex items-center gap-2.5 text-xs ${
                      idx < uploadStepIdx
                        ? 'text-emerald-300'
                        : idx === uploadStepIdx
                          ? 'text-indigo-200 font-medium'
                          : 'text-zinc-500'
                    }`}
                  >
                    {idx < uploadStepIdx ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : idx === uploadStepIdx ? (
                      <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                    ) : (
                      <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-zinc-700" />
                    )}
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="submit"
              disabled={uploading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-400 transition-colors disabled:opacity-60 shadow-lg shadow-indigo-500/20"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing Resume & Job Description...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analyze Skill Gap
                </>
              )}
            </button>
          </form>
        ) : (
          /* Polished Skill-Gap Report Card */
          <div className="space-y-5">
            {result.warning && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-amber-200">
                    Context Window Guardrail Applied
                  </p>
                  <p className="mt-0.5 text-xs text-amber-300/80">
                    {result.warning}
                  </p>
                </div>
              </div>
            )}

            {/* Metadata strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Target Role', value: result.companyRole, span: true },
                { label: 'PDF Pages', value: result.pageCount ?? '—' },
                {
                  label: 'Total Est. Tokens',
                  value: `${result.tokenStats?.totalTokens ?? 0} / ${result.tokenStats?.maxTokenBudget ?? 12000}`,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className={`rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5 ${
                    stat.span ? 'col-span-2' : ''
                  }`}
                >
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                    {stat.label}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-white truncate">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Matched & Missing Skills */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <h3 className="text-sm font-semibold text-white">
                    Matched Skills ({skillGap.matchedSkills?.length || 0})
                  </h3>
                </div>
                {skillGap.matchedSkills?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {skillGap.matchedSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500">No direct overlaps detected.</p>
                )}
              </div>

              <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  <h3 className="text-sm font-semibold text-white">
                    Missing Skills ({skillGap.missingSkills?.length || 0})
                  </h3>
                </div>
                {skillGap.missingSkills?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {skillGap.missingSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-rose-500/25 bg-rose-500/10 px-3 py-1 text-xs font-medium text-rose-300"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500">No major gaps detected.</p>
                )}
              </div>
            </div>

            {/* Extracted Projects */}
            <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-5">
              <div className="flex items-center gap-2 mb-4">
                <FolderGit2 className="h-4 w-4 text-indigo-400" />
                <h3 className="text-sm font-semibold text-white">
                  Extracted Projects ({skillGap.resumeProjects?.length || 0})
                </h3>
              </div>

              {skillGap.resumeProjects?.length ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {skillGap.resumeProjects.map((project, idx) => (
                    <div
                      key={`${project.name}-${idx}`}
                      className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4"
                    >
                      <h4 className="text-sm font-semibold text-white">
                        {project.name}
                      </h4>
                      <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">
                        {project.keyHighlight}
                      </p>
                      {project.techStack?.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {project.techStack.map((tech) => (
                            <span
                              key={tech}
                              className="rounded-md bg-zinc-800/90 px-2 py-0.5 text-[10px] font-medium text-zinc-300"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500">
                  No distinct projects were found in the uploaded resume.
                </p>
              )}
            </div>

            {/* Focus Areas */}
            <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-5">
              <div className="flex items-center gap-2 mb-3">
                <Target className="h-4 w-4 text-sky-400" />
                <h3 className="text-sm font-semibold text-white">
                  Recommended Focus Areas
                </h3>
              </div>
              {skillGap.focusAreas?.length ? (
                <ul className="space-y-2">
                  {skillGap.focusAreas.map((area, idx) => (
                    <li
                      key={`${area}-${idx}`}
                      className="flex items-start gap-2.5 text-sm text-zinc-300"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-500/15 text-[10px] font-bold text-indigo-300">
                        {idx + 1}
                      </span>
                      <span>{area}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-zinc-500">No focus areas extracted.</p>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={handleReset}
                disabled={generating}
                className="w-full sm:w-auto rounded-xl border border-zinc-800 bg-zinc-900 px-5 py-3 text-sm font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors disabled:opacity-50"
              >
                Upload Different Resume
              </button>
              <button
                type="button"
                onClick={handleGenerateAndStart}
                disabled={generating}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition-colors disabled:opacity-60 shadow-lg shadow-emerald-500/20"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Researching & Generating 5 Questions...
                  </>
                ) : (
                  <>
                    <span>Generate Questions & Start Interview</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
