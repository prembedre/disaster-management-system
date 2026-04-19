import React, { useEffect, useState } from 'react';
import { useDisasters } from '../hooks/useDisasters';
import DisasterList from '../components/disasters/DisasterList';
import LoadingSpinner from '../components/common/LoadingSpinner';

const DisastersPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <DisasterList />
    </div>
  );
};

export default DisastersPage;
