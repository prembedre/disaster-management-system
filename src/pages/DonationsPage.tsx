import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { donationApi } from '../api/donations.api';
import { Donation } from '../types';
import LoadingSpinner from '../components/common/LoadingSpinner';

const DonationsPage: React.FC = () => {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const disasterId = searchParams.get('disaster_id');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const fetchDonations = async () => {
      setLoading(true);
      try {
        const response = await donationApi.getDonations(disasterId ? parseInt(disasterId) : undefined, page);
        setDonations(response.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchDonations();
  }, [page, disasterId]);

  if (loading) return <LoadingSpinner />;

  const donorTypeColors: Record<string, string> = {
    Individual: 'bg-blue-100 text-blue-800',
    Corporate: 'bg-purple-100 text-purple-800',
    Government: 'bg-green-100 text-green-800',
    NGO: 'bg-orange-100 text-orange-800',
    'International Org': 'bg-teal-100 text-teal-800',
    Anonymous: 'bg-gray-100 text-gray-800',
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Donations</h1>
        <Link to="/donations/new" className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition-colors">
          + Record Donation
        </Link>
      </div>

      {/* Donations Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left p-4 font-semibold">Donor</th>
              <th className="text-left p-4 font-semibold">Type</th>
              <th className="text-left p-4 font-semibold">Donation Type</th>
              <th className="text-left p-4 font-semibold">Amount</th>
              <th className="text-left p-4 font-semibold">Date</th>
              <th className="text-left p-4 font-semibold">Acknowledged</th>
              <th className="text-left p-4 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {donations.map((d) => (
              <tr key={d.donation_id} className="hover:bg-gray-50">
                <td className="p-4 font-medium">{d.donor_name}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-bold ${donorTypeColors[d.donor_type]}`}>
                    {d.donor_type}
                  </span>
                </td>
                <td className="p-4">{d.donation_type}</td>
                <td className="p-4 font-mono">
                  {d.monetary_amount > 0 ? `${d.currency} ${d.monetary_amount.toLocaleString()}` : '—'}
                </td>
                <td className="p-4">{new Date(d.donation_date).toLocaleDateString()}</td>
                <td className="p-4">
                  {d.acknowledgment_sent ? (
                    <span className="text-green-600">✓ Sent</span>
                  ) : (
                    <span className="text-gray-400">Pending</span>
                  )}
                </td>
                <td className="p-4">
                  <Link to={`/donations/${d.donation_id}`} className="text-blue-600 hover:underline text-sm">
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {donations.length === 0 && (
        <p className="text-center text-gray-500 py-8">No donations recorded.</p>
      )}
    </div>
  );
};

export default DonationsPage;
