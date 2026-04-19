import React, { useEffect, useState } from 'react';
import { reportApi } from '../../api/reports.api';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import LoadingSpinner from '../common/LoadingSpinner';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#FF6B9D'];

// Format a raw date value (ISO string or Date object) → "12 Mar"
const formatDate = (raw: string | Date): string => {
  if (!raw) return '';
  // If the backend already sent a pre-formatted string (e.g. "12 Mar"), return as-is
  if (typeof raw === 'string' && !/^\d{4}-/.test(raw)) return raw;
  try {
    return new Date(raw).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  } catch {
    return String(raw);
  }
};

const NoData: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex items-center justify-center h-[300px] text-gray-400 text-sm">
    No {label} data available
  </div>
);

const AnalyticsDashboard: React.FC = () => {
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const data = await reportApi.getDashboardAnalytics();
        setAnalytics(data);
      } catch (err) {
        console.error('Failed to fetch analytics:', err);
        setError(true);
        setAnalytics(null);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error || !analytics) {
    return (
      <div className="p-8 text-center text-gray-400 border border-dashed rounded-lg">
        Analytics data unavailable — backend may be disconnected.
      </div>
    );
  }

  // Prepare chart data with formatted dates
  const disasterByType: any[] = Array.isArray(analytics.disaster_by_type) ? analytics.disaster_by_type : [];
  const victimsByPriority: any[] = Array.isArray(analytics.victims_by_priority) ? analytics.victims_by_priority : [];
  const rawDistributions: any[] = Array.isArray(analytics.daily_distributions) ? analytics.daily_distributions : [];

  const dailyDistributions = rawDistributions.map((row) => ({
    ...row,
    date: formatDate(row.date),
    quantity: Number(row.quantity) || 0,
  }));

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-blue-50 p-6 rounded-lg">
          <p className="text-gray-600">Total Disasters</p>
          <p className="text-3xl font-bold">{analytics.total_disasters ?? 0}</p>
        </div>
        <div className="bg-green-50 p-6 rounded-lg">
          <p className="text-gray-600">Total Victims</p>
          <p className="text-3xl font-bold">{analytics.total_victims ?? 0}</p>
        </div>
        <div className="bg-orange-50 p-6 rounded-lg">
          <p className="text-gray-600">Total Resources Distributed</p>
          <p className="text-3xl font-bold">{analytics.total_resources_distributed ?? 0}</p>
        </div>
        <div className="bg-purple-50 p-6 rounded-lg">
          <p className="text-gray-600">Total Donations</p>
          <p className="text-3xl font-bold">
            ₹{(((analytics.total_donations ?? 0) as number) / 100000).toFixed(1)}L
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Disaster Type Distribution */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="font-bold mb-4">Disasters by Type</h3>
          {disasterByType.length === 0 ? (
            <NoData label="disaster type" />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={disasterByType}
                  dataKey="count"
                  nameKey="type"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={({ name, percent }) =>
                    `${name} (${(percent * 100).toFixed(0)}%)`
                  }
                >
                  {disasterByType.map((_: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any) => [value, 'Count']} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Victims by Priority */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="font-bold mb-4">Victims by Priority</h3>
          {victimsByPriority.length === 0 ? (
            <NoData label="victim priority" />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={victimsByPriority} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="priority" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" name="Victims" fill="#8884d8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Resource Distribution Timeline */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="font-bold mb-4">Daily Resource Distribution Trend (Last 30 Days)</h3>
        {dailyDistributions.length === 0 ? (
          <NoData label="distribution" />
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={dailyDistributions} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12 }}
                tickFormatter={(val) => formatDate(val)}
              />
              <YAxis allowDecimals={false} />
              <Tooltip
                labelFormatter={(label) => `Date: ${formatDate(label)}`}
                formatter={(value: any) => [value, 'Quantity']}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="quantity"
                stroke="#8884d8"
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
                name="Quantity Distributed"
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
