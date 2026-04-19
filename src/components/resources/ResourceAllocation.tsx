import React, { useState } from 'react';
import { resourceApi } from '../../api/resources.api';
import { CampWithStats, Resource } from '../../types';
import { useForm } from 'react-hook-form';

interface ResourceAllocationProps {
  camp: CampWithStats;
  resources: Resource[];
}

const ResourceAllocation: React.FC<ResourceAllocationProps> = ({ camp, resources }) => {
  const { register, handleSubmit } = useForm();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const onSubmit = async (data: any) => {
    setLoading(true);
    try {
      const result = await resourceApi.allocateResourcesByPriority({
        camp_id: camp.camp_id,
        resource_id: parseInt(data.resource_id),
        total_quantity_to_distribute: parseFloat(data.quantity),
      });
      setMessage(`✅ Allocated to ${result.total_victims_served} victims`);
    } catch (error: any) {
      setMessage(`❌ ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="bg-white p-6 rounded-lg shadow space-y-4">
      <h3 className="font-bold text-lg">Priority-Based Resource Allocation</h3>

      <div>
        <label className="block text-sm font-medium mb-1">Select Resource</label>
        <select {...register('resource_id', { required: true })} className="w-full border rounded px-3 py-2">
          <option value="">Choose resource...</option>
          {resources.map((r) => (
            <option key={r.resource_id} value={r.resource_id}>
              {r.resource_name} ({r.unit_of_measurement})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Quantity to Distribute</label>
        <input
          {...register('quantity', { required: true, min: 1 })}
          type="number"
          step="0.1"
          className="w-full border rounded px-3 py-2"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? 'Allocating...' : 'Allocate Resources'}
      </button>

      {message && <p className="text-sm">{message}</p>}
    </form>
  );
};

export default ResourceAllocation;
