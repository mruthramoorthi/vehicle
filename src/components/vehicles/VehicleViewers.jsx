import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { vehicleService } from '../../services/api';

const VehicleViewers = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadViewers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadViewers = async () => {
    setLoading(true);
    try {
      const result = await vehicleService.getViewers(id);
      if (result.success) setData(result.data);
    } catch (err) {
      setError(err.message || 'Failed to load viewers');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="text-center py-8">Loading...</div>;
  if (error) return <div className="text-center py-8 text-red-600">{error}</div>;
  if (!data) return null;

  return (
    <div className="max-w-2xl mx-auto p-4">
      <button onClick={() => navigate(-1)} className="mb-4 text-blue-600 hover:underline">
        ← Back
      </button>

      <h2 className="text-lg font-semibold mb-1">
        Viewers: {data.vehicle.make} {data.vehicle.model} ({data.vehicle.year})
      </h2>
      <p className="text-sm text-gray-500 mb-4">
        {data.viewers.length} registered customer{data.viewers.length === 1 ? '' : 's'} viewed this vehicle
        {data.anonymousDevices > 0 && `, plus ${data.anonymousDevices} anonymous device${data.anonymousDevices === 1 ? '' : 's'}`}.
      </p>

      {data.viewers.length === 0 ? (
        <p className="text-gray-500">No registered customers have viewed this vehicle yet.</p>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500">
              <tr>
                <th className="px-4 py-2">Customer</th>
                <th className="px-4 py-2">Email</th>
                <th className="px-4 py-2">Times Viewed</th>
                <th className="px-4 py-2">Last Viewed</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.viewers.map((v) => (
                <tr key={v.user_id}>
                  <td className="px-4 py-2 font-medium">{v.name}</td>
                  <td className="px-4 py-2 text-gray-600">{v.email}</td>
                  <td className="px-4 py-2">{v.view_count}</td>
                  <td className="px-4 py-2">{new Date(v.last_viewed_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default VehicleViewers;
