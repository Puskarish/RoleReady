import { Link } from 'react-router-dom';
import AppShell from '../components/AppShell.jsx';

const CONTENT = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'Last updated: January 2027',
    intro:
      'Your privacy matters. This summary explains what data RoleReady processes when you practice for interviews and how it is protected.',
    sections: [
      {
        heading: '1. Resume & Job Description Data',
        body: 'Uploaded PDF resumes are parsed in memory to extract plain text and are not stored as public downloadable files. Only the extracted text needed to analyze skill gaps and run your mock session is saved inside your session record.',
      },
      {
        heading: '2. Interview Transcripts & Progress Memory',
        body: 'Your answers, feedback, scorecards, and topic progress (weak, improving, strong) are stored solely to let you review past interviews and personalize future practice sessions.',
      },
      {
        heading: '3. Support Submissions',
        body: 'When you submit a message through Help & Support or Contact Us, your name, email, category, and message are stored so your request can be tracked with a reference ID.',
      },
      {
        heading: '4. No Selling of Personal Data',
        body: 'RoleReady does not sell, rent, or trade your personal information, resumes, or interview transcripts to third-party advertisers.',
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    updated: 'Last updated: January 2027',
    intro:
      'By using RoleReady, you agree to practice responsibly and follow these straightforward guidelines.',
    sections: [
      {
        heading: '1. Purpose of the Platform',
        body: 'RoleReady is an educational mock-interview and study-planning tool. Generated questions, hints, and readiness scores are guidance to help you prepare — they do not guarantee job offers or hiring outcomes.',
      },
      {
        heading: '2. Acceptable Use',
        body: 'Do not upload malicious files, attempt to abuse rate limits, or submit content you do not have permission to use. Keep uploaded resumes focused on legitimate interview preparation.',
      },
      {
        heading: '3. Service Availability',
        body: 'We strive to keep coaching, evaluation, and reporting reliable, though brief maintenance windows or temporary AI service slowdowns may occasionally occur.',
      },
      {
        heading: '4. Feedback & Questions',
        body: 'If you have any questions about these terms or spot an issue, please reach out through our Contact Us or Help & Support pages.',
      },
    ],
  },
};

export default function LegalPage({ type = 'privacy' }) {
  const doc = CONTENT[type] || CONTENT.privacy;

  return (
    <AppShell>
      <article className="max-w-3xl mx-auto rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800/90 dark:bg-zinc-900/50 p-6 sm:p-10 shadow-xs space-y-7">
        <header className="space-y-2 border-b border-zinc-200 dark:border-zinc-800 pb-5">
          <h2 className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">
            {doc.title}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">{doc.updated}</p>
          <p className="pt-2 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
            {doc.intro}
          </p>
        </header>

        <div className="space-y-6">
          {doc.sections.map((section) => (
            <section key={section.heading} className="space-y-1.5">
              <h3 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white">
                {section.heading}
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <footer className="pt-5 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-zinc-500">Questions about this policy?</span>
          <Link
            to="/contact"
            className="font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
          >
            Contact Us →
          </Link>
        </footer>
      </article>
    </AppShell>
  );
}
