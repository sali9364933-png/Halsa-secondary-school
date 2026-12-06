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

const isAdminHash = (hash: string) =>
  hash === '#admin' || hash.startsWith('#admin/');

const SchoolAppRouter: React.FC = () => {
  const [mode, setMode] = useState<'public' | 'admin'>(() =>
    isAdminHash(window.location.hash) ? 'admin' : 'public'
  );
  const [selectedNotice, setSelectedNotice] = useState<NoticeRecord | null>(
    null
  );

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash;
      if (isAdminHash(hash)) {
        setMode('admin');
      } else if (hash === '#public' || !hash || hash === '#') {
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
