import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { campApi } from '../api/camps.api';
import { CampWithStats } from '../types';
import LoadingSpinner from '../components/common/LoadingSpinner';
import CampCapacityGauge from '../components/camps/CampCapacityGauge';

const CampDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [camp, setCamp] = useState<CampWithStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (id) {
      campApi.getCamp(parseInt(id))
        .then(setCamp)
        .catch(() => setError('Failed to load camp'))
        .finally(() => setLoading(false));
    }
  }, [id]);

  if (loading) return <LoadingSpinner />;
  if (error || !camp) return <div className="text-center text-red-500 py-12">{error || 'Camp not found'}</div>;

  const statusColors: Record<string, string> = {
    'Setting Up': 'bg-yellow-100 text-yellow-800', Operational: 'bg-green-100 text-green-800',
    Full: 'bg-red-100 text-red-800', Closed: 'bg-gray-100 text-gray-800',
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold">{camp.camp_name}</h1>
          <div className="flex gap-2 mt-2">
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusColors[camp.camp_status]}`}>
              {camp.camp_status}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700">{camp.camp_type}</span>
          </div>
        </div>
        <Link to="/camps" className="text-blue-600 hover:underline text-sm">← Back to List</Link>
      </div>

      <CampCapacityGauge camp={camp} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="font-bold text-lg mb-4">Camp Info</h3>
          <div className="space-y-2 text-sm">
            <p><span className="text-gray-500">Address:</span> {camp.location_address}</p>
            <p><span className="text-gray-500">District:</span> {camp.location_district}</p>
            <p><span className="text-gray-500">Manager:</span> {camp.camp_manager_name}</p>
            <p><span className="text-gray-500">Contact:</span> {camp.camp_contact_phone}</p>
            <p><span className="text-gray-500">Opened:</span> {camp.opened_date ? new Date(camp.opened_date).toLocaleDateString() : '—'}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="font-bold text-lg mb-4">Capacity</h3>
          <div className="space-y-2 text-sm">
            <p><span className="text-gray-500">Total Capacity:</span> {camp.total_capacity}</p>
            <p><span className="text-gray-500">Current Occupancy:</span> {camp.current_occupancy ?? 0}</p>
            <p><span className="text-gray-500">Available:</span> {camp.availability_count ?? (camp.total_capacity - (camp.current_occupancy ?? 0))}</p>
            <p><span className="text-gray-500">Disaster ID:</span> {camp.disaster_id}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <Link to={`/victims?disaster_id=${camp.disaster_id}`} className="bg-white p-4 rounded-lg shadow text-center hover:shadow-md transition text-sm">
          👥 View Victims
        </Link>
        <Link to={`/teams?disaster_id=${camp.disaster_id}`} className="bg-white p-4 rounded-lg shadow text-center hover:shadow-md transition text-sm">
          🚁 Rescue Teams
        </Link>
        <Link to={`/donations?disaster_id=${camp.disaster_id}`} className="bg-white p-4 rounded-lg shadow text-center hover:shadow-md transition text-sm">
          💰 Donations
        </Link>
      </div>
    </div>
  );
};

export default CampDetailPage;
