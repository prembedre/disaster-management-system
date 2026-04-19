import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { victimApi } from '../api/victims.api';
import { Victim } from '../types';
import LoadingSpinner from '../components/common/LoadingSpinner';
import VictimPriorityTag from '../components/victims/VictimPriorityTag';

const VictimDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [victim, setVictim] = useState<Victim | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (id) {
      victimApi.getVictim(parseInt(id))
        .then(setVictim)
        .catch(() => setError('Failed to load victim record'))
        .finally(() => setLoading(false));
    }
  }, [id]);

  if (loading) return <LoadingSpinner />;
  if (error || !victim) return <div className="text-center text-red-500 py-12">{error || 'Victim not found'}</div>;

  const statusColors: Record<string, string> = {
    Rescued: 'bg-blue-100 text-blue-800', 'In Camp': 'bg-green-100 text-green-800',
    Hospitalized: 'bg-orange-100 text-orange-800', Relocated: 'bg-teal-100 text-teal-800',
    Missing: 'bg-yellow-100 text-yellow-800', Deceased: 'bg-red-100 text-red-800',
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold">{victim.full_name}</h1>
          <div className="flex gap-2 mt-2">
            <VictimPriorityTag victim={victim} />
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusColors[victim.status] || 'bg-gray-100'}`}>
              {victim.status}
            </span>
          </div>
        </div>
        <Link to="/victims" className="text-blue-600 hover:underline text-sm">← Back to List</Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="font-bold text-lg mb-4">Personal Info</h3>
          <div className="space-y-2 text-sm">
            <p><span className="text-gray-500">Age:</span> {victim.age}</p>
            <p><span className="text-gray-500">Gender:</span> {victim.gender}</p>
            <p><span className="text-gray-500">Phone:</span> {victim.contact_phone || '—'}</p>
            <p><span className="text-gray-500">Family Size:</span> {victim.family_size}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="font-bold text-lg mb-4">Medical & Status</h3>
          <div className="space-y-2 text-sm">
            <p><span className="text-gray-500">Medical Condition:</span> {victim.medical_condition || 'None reported'}</p>
            <p><span className="text-gray-500">Special Needs:</span> {victim.special_needs || 'None'}</p>
            <p><span className="text-gray-500">Rescue Date:</span> {victim.rescue_date ? new Date(victim.rescue_date).toLocaleDateString() : '—'}</p>
            <p><span className="text-gray-500">Disaster ID:</span> {victim.disaster_id}</p>
            <p><span className="text-gray-500">Camp ID:</span> {victim.camp_id ?? 'Not assigned'}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VictimDetailPage;
