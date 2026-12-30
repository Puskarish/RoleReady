import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  FileText,
  FolderGit2,
  Layers,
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

const EXPERIENCE_LEVELS = [
  'Fresher / Intern',
  '0–2 yrs',
  '2+ yrs',
];

const UPLOAD_STEPS = [
  'Uploading your resume...',
  'Detecting role track, experience level, and pillars...',
  'Identifying your skill matches and gaps...',
];

export default function NewInterviewPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [companyRole, setCompanyRole] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [jdText, setJdText] = useState('');

  const [uploading, setUploading] = useState(false);
  const [uploadStepIdx, setUploadStepIdx] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);

  const [result, setResult] = useState(null);

  const jdWordCount = useMemo(() => {
    const cleaned = jdText.trim();
    return cleaned ? cleaned.split(/\s+/).length : 0;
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

    const timer1 = setTimeout(() => setUploadStepIdx(1), 900);
    const timer2 = setTimeout(() => setUploadStepIdx(2), 2000);

    try {
      const data = await uploadResumeSession({
        file,
        companyRole: companyRole.trim(),
        jdText: jdText.trim(),
        experienceLevel,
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
      setError(err.message || 'Failed to prepare interview questions.');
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
  const detectedRoleTrack =
    result?.roleTrack || skillGap.detectedRoleTrack || 'General Technical Role';
  const resolvedExperienceLevel =
    result?.experienceLevel ||
    skillGap.inferredExperienceLevel ||
    'Fresher / Intern';
  const corePillars =
    Array.isArray(result?.corePillars) && result.corePillars.length > 0
      ? result.corePillars
      : Array.isArray(skillGap.recommendedPillars)
        ? skillGap.recommendedPillars
        : [];

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">
            {result ? 'Skill-Gap Report Ready' : 'Start a New Mock Interview'}
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            {result
              ? `Here's how your resume stacks up for ${result.companyRole}.`
              : 'Upload your resume PDF and paste the job description to get a personalized gap analysis.'}
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10 p-4 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <p className="text-sm text-rose-800 dark:text-rose-200">{error}</p>
          </div>
        )}

        {!result ? (
          <form
            onSubmit={handleAnalyzeSubmit}
            className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-xs dark:border-zinc-800/90 dark:bg-zinc-900/50 space-y-6"
          >
            {/* PDF Drag-and-Drop Zone */}
            <div>
              <label className="block text-sm font-medium text-zinc-800 dark:text-zinc-200 mb-2">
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
                    ? 'border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-500/10'
                    : file
                      ? 'border-emerald-400 bg-emerald-50/70 dark:border-emerald-500/40 dark:bg-emerald-500/5'
                      : 'border-zinc-300 bg-zinc-50 hover:border-zinc-400 hover:bg-zinc-100/70 dark:border-zinc-700/80 dark:bg-zinc-950/50 dark:hover:border-zinc-600 dark:hover:bg-zinc-900/70'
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
                    <div className="h-11 w-11 rounded-xl bg-emerald-100 border border-emerald-200 text-emerald-700 dark:bg-emerald-500/15 dark:border-emerald-500/25 dark:text-emerald-400 flex items-center justify-center">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="text-center sm:text-left">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                        {file.name}
                      </p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">
                        {(file.size / 1024).toFixed(1)} KB · Ready for analysis
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFile(null);
                      }}
                      className="sm:ml-3 rounded-lg border border-zinc-300 bg-white p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-transparent dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800"
                      aria-label="Remove file"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="mx-auto h-12 w-12 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                      <UploadCloud className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-medium text-zinc-900 dark:text-white">
                      Drop your resume PDF here, or{' '}
                      <span className="text-indigo-600 dark:text-indigo-400 underline underline-offset-2">
                        browse
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      PDF format · Max 5 MB
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Target Company & Role + Optional Experience Level */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="companyRole"
                  className="block text-sm font-medium text-zinc-800 dark:text-zinc-200 mb-2"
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
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-white dark:placeholder:text-zinc-500 dark:focus:bg-zinc-950 disabled:opacity-50"
                />
              </div>

              <div>
                <label
                  htmlFor="experienceLevel"
                  className="block text-sm font-medium text-zinc-800 dark:text-zinc-200 mb-2"
                >
                  Experience Level{' '}
                  <span className="text-xs font-normal text-zinc-500">(optional)</span>
                </label>
                <select
                  id="experienceLevel"
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value)}
                  disabled={uploading}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-3 text-sm text-zinc-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-white dark:focus:bg-zinc-950 disabled:opacity-50"
                >
                  <option value="">Auto-detect from resume/JD</option>
                  {EXPERIENCE_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* JD Textarea */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="jdText"
                  className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
                >
                  Job Description
                </label>
                <span className="text-xs text-zinc-500 tabular-nums">
                  {jdWordCount} {jdWordCount === 1 ? 'word' : 'words'}
                </span>
              </div>
              <textarea
                id="jdText"
                rows={7}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Paste the full job description, required skills, and responsibilities..."
                disabled={uploading}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-white dark:placeholder:text-zinc-500 dark:focus:bg-zinc-950 resize-y disabled:opacity-50"
              />
            </div>

            {/* Progressive loading state */}
            {uploading && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50 dark:border-indigo-500/25 dark:bg-indigo-500/10 p-4 space-y-2">
                {UPLOAD_STEPS.map((label, idx) => (
                  <div
                    key={label}
                    className={`flex items-center gap-2.5 text-xs ${
                      idx < uploadStepIdx
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : idx === uploadStepIdx
                          ? 'text-indigo-800 dark:text-indigo-200 font-medium'
                          : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  >
                    {idx < uploadStepIdx ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : idx === uploadStepIdx ? (
                      <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                    ) : (
                      <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-zinc-300 dark:border-zinc-700" />
                    )}
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="submit"
              disabled={uploading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors disabled:opacity-60 shadow-lg shadow-indigo-500/20"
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
              <div className="rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10 p-4 flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                    Long document shortened slightly
                  </p>
                  <p className="mt-0.5 text-xs text-amber-800/80 dark:text-amber-300/80">
                    Your resume and job description were quite long, so we trimmed extra text to keep the analysis focused.
                  </p>
                </div>
              </div>
            )}

            {/* Metadata strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Target Role', value: result.companyRole, span: true },
                { label: 'Experience Level', value: resolvedExperienceLevel },
                {
                  label: 'Matched / Gaps',
                  value: `${skillGap.matchedSkills?.length || 0} / ${skillGap.missingSkills?.length || 0}`,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className={`rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/60 p-3.5 ${
                    stat.span ? 'col-span-2' : ''
                  }`}
                >
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                    {stat.label}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-zinc-900 dark:text-white truncate">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Detected Role Track & Core Pillars */}
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 dark:border-indigo-500/25 dark:bg-indigo-500/10 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Compass className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                    Detected Role Track
                  </h3>
                </div>
                <span className="inline-flex items-center rounded-full border border-indigo-300 bg-white px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-400/35 dark:bg-zinc-950/70 dark:text-indigo-300">
                  {detectedRoleTrack}
                </span>
              </div>

              <div>
                <div className="flex items-center gap-1.5 mb-2 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                  <Layers className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>Interview Core Pillars ({corePillars.length})</span>
                </div>
                {corePillars.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {corePillars.map((pillar) => (
                      <span
                        key={pillar}
                        className="rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 dark:border-indigo-500/25 dark:bg-zinc-950/60 dark:text-indigo-200"
                      >
                        {pillar}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500">
                    Pillars will be derived from the role and job description.
                  </p>
                )}
              </div>

              <p className="text-[11px] text-indigo-800/80 dark:text-indigo-200/75">
                Next step builds 10 role-adaptive questions calibrated to{' '}
                <span className="font-semibold">{resolvedExperienceLevel}</span>{' '}
                (Q1–Q3 Easy, Q4–Q7 Medium, Q8–Q10 Hard).
              </p>
            </div>

            {/* Matched & Missing Skills */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800/90 dark:bg-zinc-900/50 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                    Matched Skills ({skillGap.matchedSkills?.length || 0})
                  </h3>
                </div>
                {skillGap.matchedSkills?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {skillGap.matchedSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300 px-3 py-1 text-xs font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500">No direct overlaps detected.</p>
                )}
              </div>

              <div className="rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800/90 dark:bg-zinc-900/50 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                    Missing Skills ({skillGap.missingSkills?.length || 0})
                  </h3>
                </div>
                {skillGap.missingSkills?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {skillGap.missingSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300 px-3 py-1 text-xs font-medium"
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
            <div className="rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800/90 dark:bg-zinc-900/50 p-5">
              <div className="flex items-center gap-2 mb-4">
                <FolderGit2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                  Extracted Projects ({skillGap.resumeProjects?.length || 0})
                </h3>
              </div>

              {skillGap.resumeProjects?.length ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {skillGap.resumeProjects.map((project, idx) => (
                    <div
                      key={`${project.name}-${idx}`}
                      className="rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/60 p-4"
                    >
                      <h4 className="text-sm font-semibold text-zinc-900 dark:text-white">
                        {project.name}
                      </h4>
                      <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {project.keyHighlight}
                      </p>
                      {project.techStack?.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {project.techStack.map((tech) => (
                            <span
                              key={tech}
                              className="rounded-md bg-zinc-200/80 text-zinc-700 dark:bg-zinc-800/90 dark:text-zinc-300 px-2 py-0.5 text-[10px] font-medium"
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
            <div className="rounded-2xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800/90 dark:bg-zinc-900/50 p-5">
              <div className="flex items-center gap-2 mb-3">
                <Target className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                  Recommended Focus Areas
                </h3>
              </div>
              {skillGap.focusAreas?.length ? (
                <ul className="space-y-2">
                  {skillGap.focusAreas.map((area, idx) => (
                    <li
                      key={`${area}-${idx}`}
                      className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-zinc-300"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 text-[10px] font-bold">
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
                className="w-full sm:w-auto rounded-xl border border-zinc-200 bg-white px-5 py-3 text-sm font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white transition-colors disabled:opacity-50"
              >
                Upload Different Resume
              </button>
              <button
                type="button"
                onClick={handleGenerateAndStart}
                disabled={generating}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 transition-colors disabled:opacity-60 shadow-lg shadow-emerald-500/20"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Preparing Your Questions...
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
