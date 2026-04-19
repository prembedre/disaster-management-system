import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { volunteerApi } from '../api/volunteers.api';
import { Volunteer } from '../types';
import LoadingSpinner from '../components/common/LoadingSpinner';

const VolunteerDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [volunteer, setVolunteer] = useState<Volunteer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (id) {
      volunteerApi.getVolunteer(parseInt(id))
        .then(setVolunteer)
        .catch(() => setError('Failed to load volunteer'))
        .finally(() => setLoading(false));
    }
  }, [id]);

  if (loading) return <LoadingSpinner />;
  if (error || !volunteer) return <div className="text-center text-red-500 py-12">{error || 'Volunteer not found'}</div>;

  const statusColors: Record<string, string> = {
    Available: 'bg-green-100 text-green-800', Assigned: 'bg-blue-100 text-blue-800',
    'On Leave': 'bg-yellow-100 text-yellow-800', Inactive: 'bg-gray-100 text-gray-800',
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold">{volunteer.full_name}</h1>
          <div className="flex gap-2 mt-2">
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusColors[volunteer.availability_status]}`}>
              {volunteer.availability_status}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700">🩸 {volunteer.blood_group}</span>
          </div>
        </div>
        <Link to="/volunteers" className="text-blue-600 hover:underline text-sm">← Back to List</Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="font-bold text-lg mb-4">Personal Info</h3>
          <div className="space-y-2 text-sm">
            <p><span className="text-gray-500">Age:</span> {volunteer.age}</p>
            <p><span className="text-gray-500">Gender:</span> {volunteer.gender}</p>
            <p><span className="text-gray-500">Phone:</span> {volunteer.contact_phone}</p>
            <p><span className="text-gray-500">Email:</span> {volunteer.contact_email}</p>
            <p><span className="text-gray-500">ID Proof:</span> {volunteer.id_proof_type} — {volunteer.id_proof_number}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="font-bold text-lg mb-4">Skills</h3>
          <div className="flex flex-wrap gap-2">
            {(volunteer.skills || []).map((skill, i) => (
              <span key={i} className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold">{skill}</span>
            ))}
            {(!volunteer.skills || volunteer.skills.length === 0) && <p className="text-gray-400 text-sm">No skills listed</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VolunteerDetailPage;
