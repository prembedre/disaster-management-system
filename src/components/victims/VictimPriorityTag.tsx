import React from 'react';
import { Victim } from '../../types';

interface VictimPriorityTagProps {
  victim: Victim;
}

const VictimPriorityTag: React.FC<VictimPriorityTagProps> = ({ victim }) => {
  const colorMap = {
    Critical: 'bg-red-100 text-red-800',
    High: 'bg-orange-100 text-orange-800',
    Medium: 'bg-yellow-100 text-yellow-800',
    Low: 'bg-green-100 text-green-800',
  };

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-bold ${colorMap[victim.priority_level]}`}>
      {victim.priority_level} Priority
    </span>
  );
};

export default VictimPriorityTag;
