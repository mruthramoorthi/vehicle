import React, { useState, useEffect } from 'react';
import { vehicleDetailService } from '../../services/api';

const FeatureOptionManager = () => {
  const [types, setTypes] = useState([]);
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ detail_type_id: '', option_value: '', is_active: true });
  const [saving, setSaving] = useState(false);
  const [filterTypeId, setFilterTypeId] = useState('');

  useEffect(() => {
    loadTypes();
    loadOptions();
  }, []);

  const loadTypes = async () => {
    try {
      const result = await vehicleDetailService.listAllTypes();
      if (result.success) setTypes(result.data);
    } catch (err) {
      console.error('Failed to load detail types:', err);
    }
  };

  const loadOptions = async () => {
    setLoading(true);
    try {
      const result = await vehicleDetailService.listAllOptions();
      if (result.success) setOptions(result.data);
    } catch (err) {
      setError(err.message || 'Failed to load feature options');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({ detail_type_id: '', option_value: '', is_active: true });
    setEditingId(null);
    setFormOpen(false);
  };

  const handleEdit = (opt) => {
    setForm({
      detail_type_id: opt.detail_type_id,
      option_value: opt.option_value,
      is_active: !!opt.is_active
    });
    setEditingId(opt.id);
    setFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.detail_type_id) {
      setError('Please select a detail type');
      return;
    }
    if (!form.option_value.trim()) {
      setError('Option value is required');
      return;
    }

    setSaving(true);
    try {
      const result = editingId
        ? await vehicleDetailService.updateOption(editingId, { option_value: form.option_value, is_active: form.is_active })
        : await vehicleDetailService.createOption(form);
      if (result.success) {
        resetForm();
        loadOptions();
      }
    } catch (err) {
      setError(err.message || 'Failed to save feature option');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (opt) => {
    if (!window.confirm(`Delete option "${opt.option_value}"?`)) return;
    try {
      const result = await vehicleDetailService.deleteOption(opt.id);
      if (result.success) loadOptions();
    } catch (err) {
      alert(err.message || 'Failed to delete feature option');
    }
  };

  const visibleOptions = filterTypeId
    ? options.filter((o) => String(o.detail_type_id) === String(filterTypeId))
    : options;

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-lg font-semibold">Vehicle Features Master</h2>
          <p className="text-xs text-gray-500 mt-1">
            Pick a detail type from the Vehicle Details Master, then add the options available for it.
          </p>
        </div>
        <button
          onClick={() => { resetForm(); setFormOpen(true); }}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 shrink-0"
        >
          Add Option
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSubmit} className="bg-white p-4 rounded-lg shadow mb-4 space-y-3">
          <h3 className="font-medium">{editingId ? 'Edit Feature Option' : 'New Feature Option'}</h3>
          {error && <div className="bg-red-100 text-red-700 p-2 rounded text-sm">{error}</div>}
          <div>
            <label className="block text-sm font-medium text-gray-700">Detail Type</label>
            <select
              value={form.detail_type_id}
              onChange={(e) => setForm({ ...form, detail_type_id: e.target.value })}
              disabled={!!editingId}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              required
            >
              <option value="">Select from Vehicle Details Master...</option>
              {types.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            {editingId && <p className="text-xs text-gray-500 mt-1">Detail type can't be changed once created - delete and re-add if needed.</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Option Value</label>
            <input
              type="text"
              value={form.option_value}
              onChange={(e) => setForm({ ...form, option_value: e.target.value })}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., Alloy Wheels, Automatic Climate Control"
              required
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
            />
            Active
          </label>
          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="mb-3">
        <select
          value={filterTypeId}
          onChange={(e) => setFilterTypeId(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded text-sm"
        >
          <option value="">Filter by detail type: All</option>
          {types.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="text-gray-500">Loading...</div>
      ) : visibleOptions.length === 0 ? (
        <p className="text-gray-500">No feature options yet.</p>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500">
              <tr>
                <th className="px-4 py-2">Detail Type</th>
                <th className="px-4 py-2">Option Value</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {visibleOptions.map((opt) => (
                <tr key={opt.id}>
                  <td className="px-4 py-2 font-medium">{opt.detail_type_name}</td>
                  <td className="px-4 py-2">{opt.option_value}</td>
                  <td className="px-4 py-2">
                    <span className={`px-2 py-1 text-xs rounded ${opt.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                      {opt.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex gap-2">
                      <button onClick={() => handleEdit(opt)} className="text-blue-600 hover:underline">Edit</button>
                      <button onClick={() => handleDelete(opt)} className="text-red-600 hover:underline">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default FeatureOptionManager;
