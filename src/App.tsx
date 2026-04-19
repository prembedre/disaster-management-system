import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, Outlet, useLocation } from 'react-router-dom';
import ProtectedRoute from './components/auth/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import DisastersPage from './pages/DisastersPage';
import DisasterDetail from './pages/DisasterDetail';
import DisasterFormPage from './pages/DisasterFormPage';
import CampsPage from './pages/CampsPage';
import CampDetailPage from './pages/CampDetailPage';
import CampFormPage from './pages/CampFormPage';
import VictimsPage from './pages/VictimsPage';
import VictimDetailPage from './pages/VictimDetailPage';
import VictimFormPage from './pages/VictimFormPage';
import TeamsPage from './pages/TeamsPage';
import TeamDetailPage from './pages/TeamDetailPage';
import TeamFormPage from './pages/TeamFormPage';
import VolunteersPage from './pages/VolunteersPage';
import VolunteerDetailPage from './pages/VolunteerDetailPage';
import VolunteerFormPage from './pages/VolunteerFormPage';
import DonationsPage from './pages/DonationsPage';
import DonationDetailPage from './pages/DonationDetailPage';
import DonationFormPage from './pages/DonationFormPage';
import ReportsPage from './pages/ReportsPage';
import { useAuth } from './hooks/useAuth';

const Shell: React.FC = () => {
  const { logout, user } = useAuth();
  const location = useLocation();

  const linkClass = (path: string) => {
    const isActive =
      path === '/'
        ? location.pathname === '/'
        : location.pathname.startsWith(path);
    return `block px-4 py-2 rounded transition-colors ${
      isActive
        ? 'bg-gray-800 text-white font-semibold'
        : 'text-gray-300 hover:bg-gray-800'
    }`;
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-gray-900 text-white flex flex-col">
        <div className="p-4 border-b border-gray-800 flex items-center justify-center">
          <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center mr-2">
            <span className="text-white text-xs font-bold">🛡️</span>
          </div>
          <h2 className="text-xl font-bold">Relief System</h2>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <Link to="/" className={linkClass('/')}>Dashboard</Link>
          <Link to="/disasters" className={linkClass('/disasters')}>Disasters</Link>
          <Link to="/camps" className={linkClass('/camps')}>Relief Camps</Link>
          <Link to="/victims" className={linkClass('/victims')}>Victims</Link>
          <Link to="/teams" className={linkClass('/teams')}>Rescue Teams</Link>
          <Link to="/volunteers" className={linkClass('/volunteers')}>Volunteers</Link>
          <Link to="/donations" className={linkClass('/donations')}>Donations</Link>
          <Link to="/reports" className={linkClass('/reports')}>Reports</Link>
        </nav>

        <div className="p-4 border-t border-gray-800">
          <div className="mb-2 text-sm truncate">{user?.full_name}</div>
          <button onClick={logout} className="w-full bg-red-600 text-white py-2 rounded hover:bg-red-700 text-sm">
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content — child routes render here */}
      <main className="flex-1 overflow-y-auto p-8">
        <Outlet />
      </main>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* All protected routes share a single Shell layout */}
        <Route element={<ProtectedRoute><Shell /></ProtectedRoute>}>
          <Route index element={<Dashboard />} />

          {/* Disasters */}
          <Route path="disasters" element={<DisastersPage />} />
          <Route path="disasters/new" element={<DisasterFormPage />} />
          <Route path="disasters/:id" element={<DisasterDetail />} />
          <Route path="disasters/:id/edit" element={<DisasterFormPage />} />

          {/* Relief Camps */}
          <Route path="camps" element={<CampsPage />} />
          <Route path="camps/new" element={<CampFormPage />} />
          <Route path="camps/:id" element={<CampDetailPage />} />

          {/* Victims */}
          <Route path="victims" element={<VictimsPage />} />
          <Route path="victims/new" element={<VictimFormPage />} />
          <Route path="victims/:id" element={<VictimDetailPage />} />

          {/* Rescue Teams */}
          <Route path="teams" element={<TeamsPage />} />
          <Route path="teams/new" element={<TeamFormPage />} />
          <Route path="teams/:id" element={<TeamDetailPage />} />

          {/* Volunteers */}
          <Route path="volunteers" element={<VolunteersPage />} />
          <Route path="volunteers/new" element={<VolunteerFormPage />} />
          <Route path="volunteers/:id" element={<VolunteerDetailPage />} />

          {/* Donations */}
          <Route path="donations" element={<DonationsPage />} />
          <Route path="donations/new" element={<DonationFormPage />} />
          <Route path="donations/:id" element={<DonationDetailPage />} />

          {/* Reports */}
          <Route path="reports" element={<ReportsPage />} />
        </Route>

        {/* Fallback — unknown paths redirect to dashboard */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
