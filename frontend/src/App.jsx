import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell.jsx';
import LandingPage from './pages/LandingPage.jsx';

function ComingSoon({ title, description }) {
  return (
    <AppShell>
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
        <h2 className="text-xl font-semibold text-white">{title}</h2>
        <p className="mt-2 text-sm text-zinc-400">{description}</p>
      </div>
    </AppShell>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/dashboard"
          element={
            <ComingSoon
              title="Dashboard"
              description="Loading your interview overview next..."
            />
          }
        />
        <Route
          path="/interview/new"
          element={
            <ComingSoon
              title="New Interview Setup"
              description="Preparing the resume uploader and skill-gap analyzer..."
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
