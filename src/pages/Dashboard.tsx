import React, { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useDisasters } from '../hooks/useDisasters';
import { useCamps } from '../hooks/useCamps';
import { campApi } from '../api/camps.api';
import { victimApi } from '../api/victims.api';
import { volunteerApi } from '../api/volunteers.api';
import AnalyticsDashboard from '../components/reports/AnalyticsDashboard';
import AlertCenter from '../components/alerts/AlertCenter';
import { Link } from 'react-router-dom';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { disasters, fetchDisasters } = useDisasters();

  const [campsCount, setCampsCount] = useState<number | null>(null);
  const [victimsCount, setVictimsCount] = useState<number | null>(null);
  const [volunteersCount, setVolunteersCount] = useState<number | null>(null);

  useEffect(() => {
    fetchDisasters(1, 100, { status: 'Active' });

    // Fetch camps count
    campApi.getCamps(undefined, 1, 1).then((res) => {
      setCampsCount(res.pagination?.total ?? res.data?.length ?? 0);
    }).catch(() => setCampsCount(0));

    // Fetch victims count
    victimApi.getVictims(undefined, 1, 1).then((res) => {
      setVictimsCount(res.pagination?.total ?? res.data?.length ?? 0);
    }).catch(() => setVictimsCount(0));

    // Fetch active volunteers count
    volunteerApi.getVolunteers(1, 1, { availability_status: 'Available' }).then((res) => {
      setVolunteersCount(res.pagination?.total ?? res.data?.length ?? 0);
    }).catch(() => setVolunteersCount(0));
  }, [fetchDisasters]);

  const fmt = (val: number | null) => val === null ? '…' : val.toString();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold">Welcome, {user?.full_name}!</h1>
        <p className="text-gray-600">Disaster Relief Coordination System</p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link to="/disasters" className="bg-blue-600 text-white p-4 rounded-lg text-center hover:bg-blue-700 transition-colors">
          <div className="text-2xl font-bold">{disasters.length}</div>
          <div className="text-sm">Active Disasters</div>
        </Link>
        <Link to="/camps" className="bg-green-600 text-white p-4 rounded-lg text-center hover:bg-green-700 transition-colors">
          <div className="text-2xl font-bold">{fmt(campsCount)}</div>
          <div className="text-sm">Relief Camps</div>
        </Link>
        <Link to="/victims" className="bg-orange-600 text-white p-4 rounded-lg text-center hover:bg-orange-700 transition-colors">
          <div className="text-2xl font-bold">{fmt(victimsCount)}</div>
          <div className="text-sm">Registered Victims</div>
        </Link>
        <Link to="/volunteers" className="bg-purple-600 text-white p-4 rounded-lg text-center hover:bg-purple-700 transition-colors">
          <div className="text-2xl font-bold">{fmt(volunteersCount)}</div>
          <div className="text-sm">Active Volunteers</div>
        </Link>
      </div>

      {/* Alert Center */}
      <AlertCenter />

      {/* Analytics Dashboard */}
      <AnalyticsDashboard />
    </div>
  );
};

export default Dashboard;
