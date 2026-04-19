import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { disasterApi } from '../api/disasters.api';
import { DisasterCreateRequest } from '../types';
import LoadingSpinner from '../components/common/LoadingSpinner';

const DISASTER_TYPES = ['Flood', 'Earthquake', 'Cyclone', 'Tsunami', 'Drought', 'Wildfire', 'Landslide', 'Pandemic', 'Other'];
const SEVERITY_LEVELS = ['Low', 'Medium', 'High', 'Critical'];

const DisasterFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState<DisasterCreateRequest>({
    disaster_name: '',
    disaster_type: 'Flood',
    severity_level: 'Medium',
    location_state: '',
    location_district: '',
    start_date: new Date().toISOString().split('T')[0],
    estimated_affected_population: 0,
    description: '',
  });

  useEffect(() => {
    if (isEdit && id) {
      disasterApi.getDisaster(parseInt(id)).then((disaster) => {
        setForm({
          disaster_name: disaster.disaster_name,
          disaster_type: disaster.disaster_type,
          severity_level: disaster.severity_level,
          location_state: disaster.location_state,
          location_district: disaster.location_district,
          start_date: disaster.start_date?.split('T')[0] || '',
          estimated_affected_population: disaster.estimated_affected_population,
          description: disaster.description || '',
        });
        setLoading(false);
      }).catch(() => { setError('Failed to load disaster'); setLoading(false); });
    }
  }, [id, isEdit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      if (isEdit && id) {
        await disasterApi.updateDisaster(parseInt(id), form);
      } else {
        await disasterApi.createDisaster(form);
      }
      navigate('/disasters');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save disaster');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: name === 'estimated_affected_population' ? parseInt(value) || 0 : value }));
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">{isEdit ? 'Edit Disaster' : 'Report New Disaster'}</h1>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">{error}</div>}

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Disaster Name *</label>
          <input name="disaster_name" value={form.disaster_name} onChange={handleChange} required
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
            <select name="disaster_type" value={form.disaster_type} onChange={handleChange}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
              {DISASTER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Severity *</label>
            <select name="severity_level" value={form.severity_level} onChange={handleChange}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
              {SEVERITY_LEVELS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">State *</label>
            <input name="location_state" value={form.location_state} onChange={handleChange} required
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">District *</label>
            <input name="location_district" value={form.location_district} onChange={handleChange} required
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start Date *</label>
            <input type="date" name="start_date" value={form.start_date} onChange={handleChange} required
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Affected Population *</label>
            <input type="number" name="estimated_affected_population" value={form.estimated_affected_population} onChange={handleChange} min="0" required
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea name="description" value={form.description} onChange={handleChange} rows={3}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
        </div>

        <div className="flex gap-3 pt-4">
          <button type="submit" disabled={submitting}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 font-semibold">
            {submitting ? 'Saving...' : isEdit ? 'Update Disaster' : 'Report Disaster'}
          </button>
          <button type="button" onClick={() => navigate('/disasters')}
            className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-300">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default DisasterFormPage;
