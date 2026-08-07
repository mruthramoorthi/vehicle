import React, { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { analyticsService } from '../../services/api';

const UserTracker = () => {
  const [data, setData] = useState({ totalUsers: 0, signups: [], activeListings: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await analyticsService.getUsers();
      if (result.success) {
        setData(result.data);
      }
    } catch (error) {
      console.error('Failed to load user data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-8 text-gray-500">Loading user data...</div>;
  }

  return (
    <div className="bg-white p-4 rounded-lg shadow">
      <h3 className="font-semibold text-gray-700 mb-4">User Analytics</h3>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
        <div className="bg-purple-50 p-3 rounded">
          <p className="text-sm text-gray-600">Total Users</p>
          <p className="text-lg font-bold text-purple-600">{data.totalUsers}</p>
        </div>
        <div className="bg-blue-50 p-3 rounded">
          <p className="text-sm text-gray-600">Active Listings</p>
          <p className="text-lg font-bold text-blue-600">{data.activeListings}</p>
        </div>
        <div className="bg-green-50 p-3 rounded">
          <p className="text-sm text-gray-600">Signups (30 days)</p>
          <p className="text-lg font-bold text-green-600">
            {data.signups?.reduce((sum, d) => sum + d.count, 0) || 0}
          </p>
        </div>
      </div>

      {data.signups && data.signups.length > 0 ? (
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={data.signups}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="count" stroke="#8884d8" name="New Signups" />
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <p className="text-center text-gray-500 py-4">No signup data available</p>
      )}
    </div>
  );
};

export default UserTracker;