import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { donationApi } from '../api/donations.api';
import { Donation } from '../types';
import LoadingSpinner from '../components/common/LoadingSpinner';

const DonationDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [donation, setDonation] = useState<Donation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  useEffect(() => {
    if (id) {
      donationApi.getDonation(parseInt(id))
        .then(setDonation)
        .catch(() => setError('Failed to load donation'))
        .finally(() => setLoading(false));
    }
  }, [id]);

  const handleAcknowledge = async () => {
    if (!id) return;
    try {
      await donationApi.acknowledgeDonation(parseInt(id));
      setDonation((prev) => prev ? { ...prev, acknowledgment_sent: true } : prev);
      setActionMsg('Acknowledgment sent!');
    } catch { setActionMsg('Failed to send acknowledgment'); }
  };

  if (loading) return <LoadingSpinner />;
  if (error || !donation) return <div className="text-center text-red-500 py-12">{error || 'Donation not found'}</div>;

  const donorTypeColors: Record<string, string> = {
    Individual: 'bg-blue-100 text-blue-800', Corporate: 'bg-purple-100 text-purple-800',
    Government: 'bg-green-100 text-green-800', NGO: 'bg-orange-100 text-orange-800',
    'International Org': 'bg-teal-100 text-teal-800', Anonymous: 'bg-gray-100 text-gray-800',
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold">{donation.donor_name}</h1>
          <div className="flex gap-2 mt-2">
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${donorTypeColors[donation.donor_type]}`}>
              {donation.donor_type}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700">{donation.donation_type}</span>
          </div>
        </div>
        <Link to="/donations" className="text-blue-600 hover:underline text-sm">← Back to List</Link>
      </div>

      {actionMsg && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">{actionMsg}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="font-bold text-lg mb-4">Donation Info</h3>
          <div className="space-y-2 text-sm">
            <p><span className="text-gray-500">Amount:</span> {donation.monetary_amount > 0 ? `${donation.currency} ${donation.monetary_amount.toLocaleString()}` : '—'}</p>
            <p><span className="text-gray-500">Date:</span> {new Date(donation.donation_date).toLocaleDateString()}</p>
            <p><span className="text-gray-500">Disaster ID:</span> {donation.disaster_id}</p>
            {donation.material_description && (
              <p><span className="text-gray-500">Materials:</span> {donation.material_description}</p>
            )}
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="font-bold text-lg mb-4">Acknowledgment</h3>
          {donation.acknowledgment_sent ? (
            <div className="text-green-600 font-semibold">✓ Acknowledgment sent</div>
          ) : (
            <div>
              <p className="text-gray-500 text-sm mb-3">Acknowledgment pending</p>
              <button onClick={handleAcknowledge}
                className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700">
                Send Acknowledgment
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DonationDetailPage;
