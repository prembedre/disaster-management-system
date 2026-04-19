import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useDisasters } from '../hooks/useDisasters';
import { disasterApi } from '../api/disasters.api';
import { DisasterStats } from '../types';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { Link } from 'react-router-dom';

const DisasterDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { currentDisaster, fetchDisaster, loading } = useDisasters();
  const [stats, setStats] = useState<DisasterStats | null>(null);

  useEffect(() => {
    if (id) {
      fetchDisaster(parseInt(id));
      disasterApi.getDisasterStats(parseInt(id)).then(setStats);
    }
  }, [id, fetchDisaster]);

  if (loading || !currentDisaster) return <LoadingSpinner />;

  const severityColors: Record<string, string> = {
    Critical: 'bg-red-100 text-red-800',
    High: 'bg-orange-100 text-orange-800',
    Medium: 'bg-yellow-100 text-yellow-800',
    Low: 'bg-green-100 text-green-800',
  };

  const statusColors: Record<string, string> = {
    Active: 'bg-red-100 text-red-800',
    Contained: 'bg-yellow-100 text-yellow-800',
    Resolved: 'bg-green-100 text-green-800',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold">{currentDisaster.disaster_name}</h1>
          <div className="flex gap-2 mt-2">
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${severityColors[currentDisaster.severity_level]}`}>
              {currentDisaster.severity_level}
            </span>
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusColors[currentDisaster.status]}`}>
              {currentDisaster.status}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
              {currentDisaster.disaster_type}
            </span>
          </div>
        </div>
        <Link to={`/disasters/${id}/edit`} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
          Edit
        </Link>
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="font-bold text-lg mb-4">Location Details</h3>
          <div className="space-y-2 text-sm">
            <p><span className="text-gray-500">State:</span> {currentDisaster.location_state}</p>
            <p><span className="text-gray-500">District:</span> {currentDisaster.location_district}</p>
            {currentDisaster.location_coordinates && (
              <p><span className="text-gray-500">Coordinates:</span> {currentDisaster.location_coordinates}</p>
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="font-bold text-lg mb-4">Timeline</h3>
          <div className="space-y-2 text-sm">
            <p><span className="text-gray-500">Start Date:</span> {new Date(currentDisaster.start_date).toLocaleDateString()}</p>
            <p><span className="text-gray-500">End Date:</span> {currentDisaster.end_date ? new Date(currentDisaster.end_date).toLocaleDateString() : 'Ongoing'}</p>
            <p><span className="text-gray-500">Affected Population:</span> {currentDisaster.estimated_affected_population.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-blue-50 p-4 rounded-lg text-center">
            <p className="text-2xl font-bold text-blue-700">{stats.total_victims}</p>
            <p className="text-xs text-gray-600">Victims</p>
          </div>
          <div className="bg-green-50 p-4 rounded-lg text-center">
            <p className="text-2xl font-bold text-green-700">{stats.total_camps}</p>
            <p className="text-xs text-gray-600">Camps</p>
          </div>
          <div className="bg-orange-50 p-4 rounded-lg text-center">
            <p className="text-2xl font-bold text-orange-700">{stats.total_rescue_teams}</p>
            <p className="text-xs text-gray-600">Rescue Teams</p>
          </div>
          <div className="bg-purple-50 p-4 rounded-lg text-center">
            <p className="text-2xl font-bold text-purple-700">{stats.total_volunteers}</p>
            <p className="text-xs text-gray-600">Volunteers</p>
          </div>
          <div className="bg-teal-50 p-4 rounded-lg text-center">
            <p className="text-2xl font-bold text-teal-700">₹{(stats.total_donations / 100000).toFixed(1)}L</p>
            <p className="text-xs text-gray-600">Donations</p>
          </div>
          <div className="bg-red-50 p-4 rounded-lg text-center">
            <p className="text-2xl font-bold text-red-700">{stats.critical_victims}</p>
            <p className="text-xs text-gray-600">Critical</p>
          </div>
        </div>
      )}

      {/* Description */}
      {currentDisaster.description && (
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="font-bold text-lg mb-2">Description</h3>
          <p className="text-gray-700">{currentDisaster.description}</p>
        </div>
      )}

      {/* Quick Links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link to={`/camps?disaster_id=${id}`} className="bg-white p-4 rounded-lg shadow text-center hover:shadow-md transition">
          🏕️ View Camps
        </Link>
        <Link to={`/victims?disaster_id=${id}`} className="bg-white p-4 rounded-lg shadow text-center hover:shadow-md transition">
          👥 View Victims
        </Link>
        <Link to={`/teams?disaster_id=${id}`} className="bg-white p-4 rounded-lg shadow text-center hover:shadow-md transition">
          🚁 Rescue Teams
        </Link>
        <Link to={`/donations?disaster_id=${id}`} className="bg-white p-4 rounded-lg shadow text-center hover:shadow-md transition">
          💰 Donations
        </Link>
      </div>
    </div>
  );
};

export default DisasterDetail;
