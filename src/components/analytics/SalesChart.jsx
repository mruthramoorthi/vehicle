import React, { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import { analyticsService } from '../../services/api';

const SalesChart = () => {
  const [range, setRange] = useState('monthly');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [totalSales, setTotalSales] = useState(0);

  useEffect(() => {
    loadData();
  }, [range]);

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await analyticsService.getSales(range);
      if (result.success) {
        setData(result.data.sales || []);
        setTotalRevenue(result.data.totalRevenue || 0);
        setTotalSales(result.data.totalSales || 0);
      }
    } catch (error) {
      console.error('Failed to load sales data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-8 text-gray-500">Loading sales data...</div>;
  }

  return (
    <div className="bg-white p-4 rounded-lg shadow">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-gray-700">Sales Analytics</h3>
        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className="px-3 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
          <option value="yearly">Yearly</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div className="bg-blue-50 p-3 rounded">
          <p className="text-sm text-gray-600">Total Revenue</p>
          <p className="text-lg font-bold text-blue-600">
            ₹{totalRevenue.toLocaleString()}
          </p>
        </div>
        <div className="bg-green-50 p-3 rounded">
          <p className="text-sm text-gray-600">Total Sales</p>
          <p className="text-lg font-bold text-green-600">{totalSales}</p>
        </div>
      </div>

      {data.length === 0 ? (
        <p className="text-center text-gray-500 py-8">No sales data available</p>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="period" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="totalSales" fill="#8884d8" name="Sales Count" />
            <Bar dataKey="totalRevenue" fill="#82ca9d" name="Revenue (₹)" />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

export default SalesChart;