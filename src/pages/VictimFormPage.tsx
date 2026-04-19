import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { victimApi } from '../api/victims.api';
import { disasterApi } from '../api/disasters.api';
import { VictimCreateRequest, Disaster } from '../types';

const GENDERS = ['Male', 'Female', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const VictimFormPage: React.FC = () => {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [disasters, setDisasters] = useState<Disaster[]>([]);

  const [form, setForm] = useState<VictimCreateRequest>({
    disaster_id: 0,
    full_name: '',
    age: 0,
    gender: 'Male',
    contact_phone: '',
    family_size: 1,
    medical_condition: '',
    priority_level: 'Medium',
    special_needs: '',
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
      await victimApi.createVictim(form);
      navigate('/victims');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to register victim');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: ['age', 'family_size', 'disaster_id'].includes(name) ? parseInt(value) || 0 : value,
    }));
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Register Victim</h1>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">{error}</div>}

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Disaster *</label>
          <select name="disaster_id" value={form.disaster_id} onChange={handleChange}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
            {disasters.map((d) => <option key={d.disaster_id} value={d.disaster_id}>{d.disaster_name}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
          <input name="full_name" value={form.full_name} onChange={handleChange} required
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Age *</label>
            <input type="number" name="age" value={form.age} onChange={handleChange} min="0" required
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Gender *</label>
            <select name="gender" value={form.gender} onChange={handleChange}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
              {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Family Size *</label>
            <input type="number" name="family_size" value={form.family_size} onChange={handleChange} min="1" required
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Contact Phone</label>
          <input name="contact_phone" value={form.contact_phone} onChange={handleChange}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Priority Level</label>
            <select name="priority_level" value={form.priority_level} onChange={handleChange}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
              {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Medical Condition</label>
            <input name="medical_condition" value={form.medical_condition} onChange={handleChange}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Special Needs</label>
          <textarea name="special_needs" value={form.special_needs} onChange={handleChange} rows={2}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
        </div>

        <div className="flex gap-3 pt-4">
          <button type="submit" disabled={submitting}
            className="bg-orange-600 text-white px-6 py-2 rounded-lg hover:bg-orange-700 disabled:opacity-50 font-semibold">
            {submitting ? 'Saving...' : 'Register Victim'}
          </button>
          <button type="button" onClick={() => navigate('/victims')}
            className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-300">Cancel</button>
        </div>
      </form>
    </div>
  );
};

export default VictimFormPage;
