import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { teamApi } from '../api/teams.api';
import { RescueTeam } from '../types';
import LoadingSpinner from '../components/common/LoadingSpinner';

const TeamDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [team, setTeam] = useState<RescueTeam | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  useEffect(() => {
    if (id) {
      teamApi.getTeam(parseInt(id))
        .then(setTeam)
        .catch(() => setError('Failed to load team'))
        .finally(() => setLoading(false));
    }
  }, [id]);

  const handleDeploy = async () => {
    if (!id) return;
    const area = prompt('Enter area to assign:');
    if (!area) return;
    try {
      const updated = await teamApi.deployTeam(parseInt(id), area);
      setTeam(updated);
      setActionMsg('Team deployed successfully!');
    } catch { setActionMsg('Failed to deploy team'); }
  };

  const handleReturn = async () => {
    if (!id) return;
    try {
      const updated = await teamApi.returnTeam(parseInt(id));
      setTeam(updated);
      setActionMsg('Team returned successfully!');
    } catch { setActionMsg('Failed to return team'); }
  };

  if (loading) return <LoadingSpinner />;
  if (error || !team) return <div className="text-center text-red-500 py-12">{error || 'Team not found'}</div>;

  const statusColors: Record<string, string> = {
    Standby: 'bg-gray-100 text-gray-800', Deployed: 'bg-blue-100 text-blue-800',
    'On Mission': 'bg-orange-100 text-orange-800', Returned: 'bg-green-100 text-green-800',
    Decommissioned: 'bg-red-100 text-red-800',
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold">{team.team_name}</h1>
          <div className="flex gap-2 mt-2">
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusColors[team.deployment_status]}`}>
              {team.deployment_status}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700">{team.team_type}</span>
          </div>
        </div>
        <Link to="/teams" className="text-blue-600 hover:underline text-sm">← Back to List</Link>
      </div>

      {actionMsg && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">{actionMsg}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="font-bold text-lg mb-4">Team Info</h3>
          <div className="space-y-2 text-sm">
            <p><span className="text-gray-500">Organization:</span> {team.organization}</p>
            <p><span className="text-gray-500">Leader:</span> {team.team_leader_name}</p>
            <p><span className="text-gray-500">Contact:</span> {team.team_leader_contact}</p>
            <p><span className="text-gray-500">Members:</span> {team.member_count}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="font-bold text-lg mb-4">Deployment</h3>
          <div className="space-y-2 text-sm">
            <p><span className="text-gray-500">Area Assigned:</span> {team.area_assigned || 'Not assigned'}</p>
            <p><span className="text-gray-500">Deployment Date:</span> {team.deployment_date ? new Date(team.deployment_date).toLocaleDateString() : '—'}</p>
            <p><span className="text-gray-500">Disaster ID:</span> {team.disaster_id}</p>
          </div>
          <div className="mt-4 flex gap-2">
            {team.deployment_status === 'Standby' && (
              <button onClick={handleDeploy} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">Deploy</button>
            )}
            {(team.deployment_status === 'Deployed' || team.deployment_status === 'On Mission') && (
              <button onClick={handleReturn} className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700">Return</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeamDetailPage;
