
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navigation from './components/Navigation.tsx';
import DeployPage from './pages/DeployPage.tsx';
import HistoryPage from './pages/HistoryPage.tsx';

const App: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-950">
      <Navigation />
      <main className="relative">
        {/* Background gradient effects */}
        <div className="pointer-events-none absolute -top-24 left-1/2 h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-indigo-600/10 blur-[120px]" />
        <div className="pointer-events-none absolute top-1/2 right-0 h-[300px] w-[300px] rounded-full bg-slate-800/20 blur-[100px]" />
        
        <Routes>
          <Route path="/" element={<Navigate to="/deploy" replace />} />
          <Route path="/deploy" element={<DeployPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="*" element={<Navigate to="/deploy" replace />} />
        </Routes>
      </main>
      
      <footer className="mt-20 border-t border-slate-900 px-4 py-8 text-center text-sm text-slate-600">
        <p>© 2024 DeployHub — Engineered for speed and reliability.</p>
      </footer>
    </div>
  );
};

export default App;
