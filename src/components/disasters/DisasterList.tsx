import React, { useEffect, useState } from 'react';
import { useDisasters } from '../../hooks/useDisasters';
import DisasterCard from './DisasterCard';
import LoadingSpinner from '../common/LoadingSpinner';
import { Link } from 'react-router-dom';

const DisasterList: React.FC = () => {
  const { disasters, loading, fetchDisasters } = useDisasters();
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({});

  useEffect(() => {
    fetchDisasters(page, 10, filters);
  }, [page, filters]);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Active Disasters</h1>
        <Link to="/disasters/new" className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700">
          Report New Disaster
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {disasters.map((disaster) => (
          <DisasterCard key={disaster.disaster_id} disaster={disaster} />
        ))}
      </div>

      {disasters.length === 0 && <p className="text-center text-gray-500">No disasters recorded.</p>}
    </div>
  );
};

export default DisasterList;
