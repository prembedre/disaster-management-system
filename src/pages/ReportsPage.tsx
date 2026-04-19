import React from 'react';
import AnalyticsDashboard from '../components/reports/AnalyticsDashboard';

const ReportsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Reports & Analytics</h1>
      <AnalyticsDashboard />
    </div>
  );
};

export default ReportsPage;
