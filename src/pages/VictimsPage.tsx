import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useVictims } from '../hooks/useVictims';
import VictimPriorityTag from '../components/victims/VictimPriorityTag';
import LoadingSpinner from '../components/common/LoadingSpinner';

const VictimsPage: React.FC = () => {
  const { victims, loading, fetchVictims } = useVictims();
  const [searchParams] = useSearchParams();
  const disasterId = searchParams.get('disaster_id');
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  useEffect(() => {
    const filters: any = {};
    if (statusFilter) filters.status = statusFilter;
    if (priorityFilter) filters.priority = priorityFilter;
    fetchVictims(disasterId ? parseInt(disasterId) : undefined, page, 15, filters);
  }, [page, disasterId, statusFilter, priorityFilter, fetchVictims]);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Victims Registry</h1>
        <Link to="/victims/new" className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors">
          + Register Victim
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-4 flex-wrap">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="Rescued">Rescued</option>
          <option value="In Camp">In Camp</option>
          <option value="Hospitalized">Hospitalized</option>
          <option value="Relocated">Relocated</option>
          <option value="Missing">Missing</option>
          <option value="Deceased">Deceased</option>
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm"
        >
          <option value="">All Priorities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
      </div>

      {/* Victims Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left p-4 font-semibold">Name</th>
              <th className="text-left p-4 font-semibold">Age/Gender</th>
              <th className="text-left p-4 font-semibold">Status</th>
              <th className="text-left p-4 font-semibold">Priority</th>
              <th className="text-left p-4 font-semibold">Family Size</th>
              <th className="text-left p-4 font-semibold">Medical</th>
              <th className="text-left p-4 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {victims.map((victim) => (
              <tr key={victim.victim_id} className="hover:bg-gray-50">
                <td className="p-4 font-medium">{victim.full_name}</td>
                <td className="p-4">{victim.age} / {victim.gender}</td>
                <td className="p-4">
                  <span className="px-2 py-1 rounded text-xs bg-gray-100">{victim.status}</span>
                </td>
                <td className="p-4">
                  <VictimPriorityTag victim={victim} />
                </td>
                <td className="p-4">{victim.family_size}</td>
                <td className="p-4 text-gray-500">{victim.medical_condition || '—'}</td>
                <td className="p-4">
                  <Link to={`/victims/${victim.victim_id}`} className="text-blue-600 hover:underline text-sm">
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {victims.length === 0 && (
        <p className="text-center text-gray-500 py-8">No victims found.</p>
      )}
    </div>
  );
};

export default VictimsPage;
