import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useCamps } from '../hooks/useCamps';
import { CampWithStats } from '../types';
import CampCapacityGauge from '../components/camps/CampCapacityGauge';
import LoadingSpinner from '../components/common/LoadingSpinner';

const CampsPage: React.FC = () => {
  const { camps: rawCamps, loading, error, fetchCamps } = useCamps();
  const camps: CampWithStats[] = Array.isArray(rawCamps) ? rawCamps : [];
  const [searchParams] = useSearchParams();
  const disasterId = searchParams.get('disaster_id');
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchCamps(disasterId ? parseInt(disasterId) : undefined, page, 12);
  }, [page, disasterId, fetchCamps]);

  if (loading) return <LoadingSpinner />;

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 text-lg">Error loading camps</p>
        <p className="text-gray-400 text-sm mt-2">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Relief Camps</h1>
        <Link to="/camps/new" className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors">
          + Add New Camp
        </Link>
      </div>

      {/* Camp Status Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-green-50 p-4 rounded-lg text-center">
          <p className="text-2xl font-bold text-green-700">
            {camps.filter((c: CampWithStats) => c.camp_status === 'Operational').length}
          </p>
          <p className="text-xs text-gray-600">Operational</p>
        </div>
        <div className="bg-yellow-50 p-4 rounded-lg text-center">
          <p className="text-2xl font-bold text-yellow-700">
            {camps.filter((c: CampWithStats) => c.camp_status === 'Setting Up').length}
          </p>
          <p className="text-xs text-gray-600">Setting Up</p>
        </div>
        <div className="bg-red-50 p-4 rounded-lg text-center">
          <p className="text-2xl font-bold text-red-700">
            {camps.filter((c: CampWithStats) => c.camp_status === 'Full').length}
          </p>
          <p className="text-xs text-gray-600">Full</p>
        </div>
        <div className="bg-gray-50 p-4 rounded-lg text-center">
          <p className="text-2xl font-bold text-gray-700">
            {camps.filter((c: CampWithStats) => c.camp_status === 'Closed').length}
          </p>
          <p className="text-xs text-gray-600">Closed</p>
        </div>
      </div>

      {/* Camp Capacity Gauges */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {camps.map((camp: CampWithStats) => (
          <Link key={camp.camp_id} to={`/camps/${camp.camp_id}`}>
            <CampCapacityGauge camp={camp} />
          </Link>
        ))}
      </div>

      {camps.length === 0 && (
        <p className="text-center text-gray-500 py-8">No camps found.</p>
      )}
    </div>
  );
};

export default CampsPage;
