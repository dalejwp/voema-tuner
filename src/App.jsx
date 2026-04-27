import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';

import Welcome from './pages/Welcome';
import Connect from './pages/Connect';
import Dashboard from './pages/Dashboard';
import Maps from './pages/Maps';
import FlashManager from './pages/FlashManager';
import DataLogger from './pages/DataLogger';
import TuneStages from './pages/TuneStages';
import ExhaustProfile from './pages/ExhaustProfile';
import KnockMonitor from './pages/KnockMonitor';
import Settings from './pages/Settings';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Welcome />} />
      <Route element={<Layout />}>
        <Route path="/connect" element={<Connect />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/maps" element={<Maps />} />
        <Route path="/flash" element={<FlashManager />} />
        <Route path="/logger" element={<DataLogger />} />
        <Route path="/stages" element={<TuneStages />} />
        <Route path="/exhaust" element={<ExhaustProfile />} />
        <Route path="/knock" element={<KnockMonitor />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}
