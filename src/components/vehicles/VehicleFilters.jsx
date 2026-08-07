import React, { useState, useEffect } from 'react';
import { categoryService } from '../../services/api';

const VehicleFilters = ({ filters, setFilters }) => {
  const [categories, setCategories] = useState([]);
  const [localFilters, setLocalFilters] = useState({
    company: filters.company || '',
    minBudget: filters.minBudget || '',
    maxBudget: filters.maxBudget || '',
    category_id: filters.category_id || ''
  });

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const result = await categoryService.list('in');
      if (result.success) setCategories(result.data);
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setLocalFilters({ ...localFilters, [name]: value });
  };

  const handleApply = (e) => {
    e.preventDefault();
    const filtered = {};
    for (const [key, value] of Object.entries(localFilters)) {
      if (value) filtered[key] = value;
    }
    setFilters(filtered);
  };

  const handleReset = () => {
    setLocalFilters({ company: '', minBudget: '', maxBudget: '', category_id: '' });
    setFilters({});
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow">
      <h3 className="font-semibold text-gray-700 mb-4">Filters</h3>
      <form onSubmit={handleApply}>
        <div className="space-y-3">
          <div>
            <label className="block text-sm text-gray-600 mb-1">Company</label>
            <input
              type="text"
              name="company"
              value={localFilters.company}
              onChange={handleChange}
              placeholder="e.g., Toyota"
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Category</label>
            <select
              name="category_id"
              value={localFilters.category_id}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Budget Range</label>
            <div className="flex space-x-2">
              <input
                type="number"
                name="minBudget"
                value={localFilters.minBudget}
                onChange={handleChange}
                placeholder="Min"
                className="w-1/2 px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="number"
                name="maxBudget"
                value={localFilters.maxBudget}
                onChange={handleChange}
                placeholder="Max"
                className="w-1/2 px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <div className="flex space-x-2">
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
            >
              Reset
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default VehicleFilters;
