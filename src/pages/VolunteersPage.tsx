import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { volunteerApi } from '../api/volunteers.api';
import { Volunteer } from '../types';
import LoadingSpinner from '../components/common/LoadingSpinner';

const VolunteersPage: React.FC = () => {
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    const fetchVolunteers = async () => {
      setLoading(true);
      try {
        const filters: any = {};
        if (statusFilter) filters.availability_status = statusFilter;
        const response = await volunteerApi.getVolunteers(page, 15, filters);
        setVolunteers(response.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchVolunteers();
  }, [page, statusFilter]);

  if (loading) return <LoadingSpinner />;

  const statusColors: Record<string, string> = {
    Available: 'bg-green-100 text-green-800',
    Assigned: 'bg-blue-100 text-blue-800',
    'On Leave': 'bg-yellow-100 text-yellow-800',
    Inactive: 'bg-gray-100 text-gray-800',
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Volunteers</h1>
        <Link to="/volunteers/new" className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors">
          + Register Volunteer
        </Link>
      </div>

      {/* Filter */}
      <div className="flex gap-4">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="Available">Available</option>
          <option value="Assigned">Assigned</option>
          <option value="On Leave">On Leave</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {/* Volunteers Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left p-4 font-semibold">Name</th>
              <th className="text-left p-4 font-semibold">Age/Gender</th>
              <th className="text-left p-4 font-semibold">Contact</th>
              <th className="text-left p-4 font-semibold">Skills</th>
              <th className="text-left p-4 font-semibold">Status</th>
              <th className="text-left p-4 font-semibold">Blood Group</th>
              <th className="text-left p-4 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {volunteers.map((v) => (
              <tr key={v.volunteer_id} className="hover:bg-gray-50">
                <td className="p-4 font-medium">{v.full_name}</td>
                <td className="p-4">{v.age} / {v.gender}</td>
                <td className="p-4 text-sm">
                  <div>{v.contact_phone}</div>
                  <div className="text-gray-400">{v.contact_email}</div>
                </td>
                <td className="p-4">
                  <div className="flex flex-wrap gap-1">
                    {v.skills.slice(0, 3).map((skill, i) => (
                      <span key={i} className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded">
                        {skill}
                      </span>
                    ))}
                    {v.skills.length > 3 && (
                      <span className="text-gray-400 text-xs">+{v.skills.length - 3}</span>
                    )}
                  </div>
                </td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-bold ${statusColors[v.availability_status]}`}>
                    {v.availability_status}
                  </span>
                </td>
                <td className="p-4 font-mono text-sm">{v.blood_group}</td>
                <td className="p-4">
                  <Link to={`/volunteers/${v.volunteer_id}`} className="text-blue-600 hover:underline text-sm">
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {volunteers.length === 0 && (
        <p className="text-center text-gray-500 py-8">No volunteers found.</p>
      )}
    </div>
  );
};

export default VolunteersPage;
