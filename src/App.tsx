/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useState } from 'react';
import { AdminShell } from './components/admin/AdminShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NoticeModal } from './components/public/NoticeModal';
import { ThreeDSchoolPage } from './components/three/ThreeDSchoolPage';
import { SchoolProvider } from './context/SchoolContext';
import { NoticeRecord } from './types/school';

const SchoolAppRouter: React.FC = () => {
  const [mode, setMode] = useState<'public' | 'admin'>(() =>
    window.location.hash === '#admin' ? 'admin' : 'public'
  );
  const [selectedNotice, setSelectedNotice] = useState<NoticeRecord | null>(
    null
  );

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#admin') {
        setMode('admin');
      } else if (window.location.hash === '#public' || !window.location.hash) {
        setMode('public');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openAdmin = () => {
    setMode('admin');
    window.location.hash = 'admin';
    window.scrollTo({ top: 0 });
  };

  const exitAdmin = () => {
    setMode('public');
    history.replaceState(null, '', '#');
    window.scrollTo({ top: 0 });
  };

  if (mode === 'admin') {
    return <AdminShell onExitAdmin={exitAdmin} />;
  }

  return (
    <>
      <ThreeDSchoolPage
        onOpenAdmin={openAdmin}
        onSelectNotice={setSelectedNotice}
      />
      <NoticeModal
        notice={selectedNotice}
        onClose={() => setSelectedNotice(null)}
      />
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <SchoolProvider>
        <SchoolAppRouter />
      </SchoolProvider>
    </ErrorBoundary>
  );
}
