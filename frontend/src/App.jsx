import { BrowserRouter, Route, Routes } from 'react-router-dom';
import LandingPage from './pages/LandingPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import NewInterviewPage from './pages/NewInterviewPage.jsx';
import LiveInterviewPage from './pages/LiveInterviewPage.jsx';
import ScorecardPage from './pages/ScorecardPage.jsx';
import MemoryBankPage from './pages/MemoryBankPage.jsx';
import SupportPage from './pages/SupportPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/interview/new" element={<NewInterviewPage />} />
        <Route path="/interview/:sessionId" element={<LiveInterviewPage />} />
        <Route path="/interview/:sessionId/report" element={<ScorecardPage />} />
        <Route path="/memory" element={<MemoryBankPage />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
