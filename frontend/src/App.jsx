import { useEffect, useState } from 'react';
import { silentRefresh, logout } from './lib/api';
import { Login } from './components/auth/Login';
import { NursePanel } from './components/nurse/NursePanel';
import { DoctorPanel } from './components/doctor/DoctorPanel';
import { MasterAdminPanel } from './components/admin/MasterAdminPanel';

export default function App() {
  const [session, setSession] = useState(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await silentRefresh();
        if (!cancelled) setSession(r);
      } finally {
        if (!cancelled) setBooting(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const handleLogout = async () => {
    await logout(session?.accessToken);
    setSession(null);
  };

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-light to-gray-light">
        <div className="bg-surface border border-border rounded-xl p-10 w-full max-w-sm shadow-lg text-center">
          <div className="flex items-center justify-center gap-2.5 mb-4">
            <div className="spinner mx-auto" />
            <span className="text-muted text-sm">Restoring session…</span>
          </div>
          <p className="text-muted text-xs">Using HttpOnly refresh cookie</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return <Login onLogin={setSession} />;
  }

  const { accessToken: token, user } = session;

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      {/* Topbar */}
      <header className="topbar">
        <div className="topbar-brand">
          <div className="w-8 h-8 bg-primary text-white rounded-lg flex items-center justify-center text-lg font-bold">+</div>
          <strong className="text-sm">Lattice<span className="text-primary">Care</span></strong>
        </div>
        <div className="topbar-info">
          <span className="text-muted text-xs">{user.email}</span>
          <span className={`pill ${user.role === 'SUPER_ADMIN' ? 'pill-red' : user.role === 'DOCTOR' ? 'pill-blue' : 'pill-green'}`}>
            {user.role}
          </span>
          {user.ward && <span className="pill pill-gray">{user.ward}</span>}
          <span className="text-muted text-xs">API {import.meta.env.VITE_API_URL || 'http://localhost:4000'}</span>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={handleLogout}>Sign out</button>
      </header>

      {/* Main */}
      <main className="p-6 flex-1">
        {user.role === 'NURSE'        && <NursePanel        token={token} user={user} />}
        {user.role === 'DOCTOR'       && <DoctorPanel       token={token} user={user} />}
        {user.role === 'SUPER_ADMIN'  && <MasterAdminPanel  token={token} user={user} />}
        {!['NURSE', 'DOCTOR', 'SUPER_ADMIN'].includes(user.role) && (
          <div className="card"><p className="text-sm text-muted">No panel for role: {user.role}</p></div>
        )}
      </main>
    </div>
  );
}
