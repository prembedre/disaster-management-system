import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { campApi } from '../api/camps.api';
import { disasterApi } from '../api/disasters.api';
import { CampCreateRequest, Disaster } from '../types';

const CAMP_TYPES = ['Temporary Shelter', 'Medical Camp', 'Food Distribution Center', 'Multi-Purpose'];

const CampFormPage: React.FC = () => {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [disasters, setDisasters] = useState<Disaster[]>([]);

  const [form, setForm] = useState<CampCreateRequest>({
    disaster_id: 0,
    camp_name: '',
    camp_type: 'Temporary Shelter',
    location_address: '',
    location_district: '',
    total_capacity: 100,
    camp_manager_name: '',
    camp_contact_phone: '',
    opened_date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    disasterApi.getDisasters(1, 100).then((res) => {
      setDisasters(res.data);
      if (res.data.length > 0) setForm((p) => ({ ...p, disaster_id: res.data[0].disaster_id }));
    }).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await campApi.createCamp(form);
      navigate('/camps');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create camp');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: ['disaster_id', 'total_capacity'].includes(name) ? parseInt(value) || 0 : value,
    }));
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Add New Camp</h1>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">{error}</div>}

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Disaster *</label>
          <select name="disaster_id" value={form.disaster_id} onChange={handleChange}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
            {disasters.map((d) => <option key={d.disaster_id} value={d.disaster_id}>{d.disaster_name}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Camp Name *</label>
            <input name="camp_name" value={form.camp_name} onChange={handleChange} required
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Camp Type *</label>
            <select name="camp_type" value={form.camp_type} onChange={handleChange}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
              {CAMP_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Location Address *</label>
            <input name="location_address" value={form.location_address} onChange={handleChange} required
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
            <label className="block text-sm font-medium text-gray-700 mb-1">Total Capacity *</label>
            <input type="number" name="total_capacity" value={form.total_capacity} onChange={handleChange} min="1" required
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Opened Date *</label>
            <input type="date" name="opened_date" value={form.opened_date} onChange={handleChange} required
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Camp Manager *</label>
            <input name="camp_manager_name" value={form.camp_manager_name} onChange={handleChange} required
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Contact Phone *</label>
            <input name="camp_contact_phone" value={form.camp_contact_phone} onChange={handleChange} required
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
        </div>

        <div className="flex gap-3 pt-4">
          <button type="submit" disabled={submitting}
            className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 font-semibold">
            {submitting ? 'Saving...' : 'Add Camp'}
          </button>
          <button type="button" onClick={() => navigate('/camps')}
            className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-300">Cancel</button>
        </div>
      </form>
    </div>
  );
};

export default CampFormPage;
