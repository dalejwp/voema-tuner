import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/connect':   'Connect Device',
  '/maps':      'Map Editor',
  '/flash':     'Flash Manager',
  '/logger':    'Data Logger',
  '/stages':    'Tune Stages',
  '/knock':     'Knock Monitor',
  '/settings':  'Settings',
};

export default function Layout() {
  const location = useLocation();
  const title = PAGE_TITLES[location.pathname] || 'VOEMA';

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', backgroundColor: '#f8f8f8' }}>
      <Sidebar />

      {/* Main content — offset for fixed sidebar */}
      <div style={{ marginLeft: 220, flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <TopBar title={title} />

        {/* Scrollable page content */}
        <main style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
