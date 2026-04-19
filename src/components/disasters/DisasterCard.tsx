import React from 'react';
import { Link } from 'react-router-dom';
import { Disaster } from '../../types';

interface DisasterCardProps {
  disaster: Disaster;
}

const DisasterCard: React.FC<DisasterCardProps> = ({ disaster }) => {
  const severityColors: Record<string, string> = {
    Critical: 'bg-red-100 text-red-800',
    High: 'bg-orange-100 text-orange-800',
    Medium: 'bg-yellow-100 text-yellow-800',
    Low: 'bg-green-100 text-green-800',
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition">
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-xl font-bold truncate pr-4">{disaster.disaster_name}</h3>
        <span className={`px-2 py-1 rounded-full text-xs font-bold whitespace-nowrap ${severityColors[disaster.severity_level]}`}>
          {disaster.severity_level}
        </span>
      </div>
      
      <div className="space-y-2 text-sm text-gray-600 mb-6">
        <p>🌋 Type: {disaster.disaster_type}</p>
        <p>📍 Location: {disaster.location_district}, {disaster.location_state}</p>
        <p>👥 Affected: {disaster.estimated_affected_population.toLocaleString()}</p>
      </div>

      <Link 
        to={`/disasters/${disaster.disaster_id}`}
        className="block text-center w-full bg-blue-50 text-blue-600 py-2 rounded font-semibold hover:bg-blue-100 transition"
      >
        View Details
      </Link>
    </div>
  );
};

export default DisasterCard;
