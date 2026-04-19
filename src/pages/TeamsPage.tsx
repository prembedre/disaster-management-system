import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { teamApi } from '../api/teams.api';
import { RescueTeam } from '../types';
import LoadingSpinner from '../components/common/LoadingSpinner';

const TeamsPage: React.FC = () => {
  const [teams, setTeams] = useState<RescueTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const disasterId = searchParams.get('disaster_id');

  useEffect(() => {
    const fetchTeams = async () => {
      setLoading(true);
      try {
        const response = await teamApi.getTeams(disasterId ? parseInt(disasterId) : undefined);
        setTeams(response.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchTeams();
  }, [disasterId]);

  if (loading) return <LoadingSpinner />;

  const statusColors: Record<string, string> = {
    Standby: 'bg-gray-100 text-gray-800',
    Deployed: 'bg-blue-100 text-blue-800',
    'On Mission': 'bg-orange-100 text-orange-800',
    Returned: 'bg-green-100 text-green-800',
    Decommissioned: 'bg-red-100 text-red-800',
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Rescue Teams</h1>
        <Link to="/teams/new" className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors">
          + Add Team
        </Link>
      </div>

      {/* Team Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {teams.map((team) => (
          <div key={team.team_id} className="bg-white p-6 rounded-lg shadow hover:shadow-md transition">
            <div className="flex justify-between items-start mb-3">
              <h3 className="font-bold text-lg">{team.team_name}</h3>
              <span className={`px-2 py-1 rounded-full text-xs font-bold ${statusColors[team.deployment_status]}`}>
                {team.deployment_status}
              </span>
            </div>
            <div className="space-y-1 text-sm text-gray-600">
              <p>🏷️ {team.team_type}</p>
              <p>🏢 {team.organization}</p>
              <p>👤 {team.team_leader_name}</p>
              <p>👥 {team.member_count} members</p>
              {team.area_assigned && <p>📍 {team.area_assigned}</p>}
            </div>
            <div className="mt-4 flex gap-2">
              <Link to={`/teams/${team.team_id}`} className="text-blue-600 hover:underline text-sm">
                View Details
              </Link>
            </div>
          </div>
        ))}
      </div>

      {teams.length === 0 && (
        <p className="text-center text-gray-500 py-8">No rescue teams found.</p>
      )}
    </div>
  );
};

export default TeamsPage;
