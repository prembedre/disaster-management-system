import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { donationApi } from '../api/donations.api';
import { disasterApi } from '../api/disasters.api';
import { DonationCreateRequest, Disaster } from '../types';

const DONOR_TYPES = ['Individual', 'Corporate', 'Government', 'NGO', 'International Org', 'Anonymous'];
const DONATION_TYPES = ['Monetary', 'Material', 'Both'];

const DonationFormPage: React.FC = () => {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [disasters, setDisasters] = useState<Disaster[]>([]);

  const [form, setForm] = useState<DonationCreateRequest>({
    disaster_id: 0,
    donor_name: '',
    donor_type: 'Individual',
    donation_type: 'Monetary',
    monetary_amount: 0,
    currency: 'INR',
    material_description: '',
    donation_date: new Date().toISOString().split('T')[0],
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
      await donationApi.createDonation(form);
      navigate('/donations');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to record donation');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: ['disaster_id', 'monetary_amount'].includes(name) ? parseFloat(value) || 0 : value,
    }));
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Record Donation</h1>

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
          <label className="block text-sm font-medium text-gray-700 mb-1">Donor Name *</label>
          <input name="donor_name" value={form.donor_name} onChange={handleChange} required
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Donor Type *</label>
            <select name="donor_type" value={form.donor_type} onChange={handleChange}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
              {DONOR_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Donation Type *</label>
            <select name="donation_type" value={form.donation_type} onChange={handleChange}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
              {DONATION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>

        {(form.donation_type === 'Monetary' || form.donation_type === 'Both') && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
              <input type="number" name="monetary_amount" value={form.monetary_amount} onChange={handleChange} min="0" step="0.01"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
              <input name="currency" value={form.currency} onChange={handleChange}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
          </div>
        )}

        {(form.donation_type === 'Material' || form.donation_type === 'Both') && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Material Description</label>
            <textarea name="material_description" value={form.material_description} onChange={handleChange} rows={2}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Donation Date *</label>
          <input type="date" name="donation_date" value={form.donation_date} onChange={handleChange} required
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
        </div>

        <div className="flex gap-3 pt-4">
          <button type="submit" disabled={submitting}
            className="bg-teal-600 text-white px-6 py-2 rounded-lg hover:bg-teal-700 disabled:opacity-50 font-semibold">
            {submitting ? 'Saving...' : 'Record Donation'}
          </button>
          <button type="button" onClick={() => navigate('/donations')}
            className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-300">Cancel</button>
        </div>
      </form>
    </div>
  );
};

export default DonationFormPage;
