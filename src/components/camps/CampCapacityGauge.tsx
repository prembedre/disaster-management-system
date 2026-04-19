import React from 'react';
import { CampWithStats } from '../../types';

interface CampCapacityGaugeProps {
  camp: CampWithStats;
}

const CampCapacityGauge: React.FC<CampCapacityGaugeProps> = ({ camp }) => {
  if (!camp) {
    return <div className="p-4 bg-white rounded-lg shadow text-gray-400 text-sm">Camp data unavailable</div>;
  }

  const percentage = Number(camp.utilization_rate) || 0;
  const getColor = () => {
    if (percentage >= 90) return 'bg-red-500';
    if (percentage >= 70) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  return (
    <div className="p-4 bg-white rounded-lg shadow">
      <div className="flex justify-between items-center mb-2">
        <h3 className="font-semibold">{camp.camp_name || 'Unnamed Camp'}</h3>
        <span className="text-sm font-bold">{percentage.toFixed(1)}%</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-3">
        <div className={`${getColor()} h-3 rounded-full`} style={{ width: `${Math.min(percentage, 100)}%` }} />
      </div>
      <div className="text-xs text-gray-600 mt-2">
        {Number(camp.current_occupancy) || 0} / {Number(camp.total_capacity) || 0} people
      </div>
    </div>
  );
};

export default CampCapacityGauge;
