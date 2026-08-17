import React, { useState, useEffect } from 'react';
import { vehicleDetailService } from '../../services/api';

const DetailTypeManager = () => {
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', is_active: true });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadTypes();
  }, []);

  const loadTypes = async () => {
    setLoading(true);
    try {
      const result = await vehicleDetailService.listAllTypes();
      if (result.success) setTypes(result.data);
    } catch (err) {
      setError(err.message || 'Failed to load detail types');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({ name: '', description: '', is_active: true });
    setEditingId(null);
    setFormOpen(false);
  };

  const handleEdit = (type) => {
    setForm({ name: type.name, description: type.description || '', is_active: !!type.is_active });
    setEditingId(type.id);
    setFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name || form.name.trim().length < 2) {
      setError('Name must be at least 2 characters');
      return;
    }

    setSaving(true);
    try {
      const result = editingId
        ? await vehicleDetailService.updateType(editingId, form)
        : await vehicleDetailService.createType(form);
      if (result.success) {
        resetForm();
        loadTypes();
      }
    } catch (err) {
      setError(err.message || 'Failed to save detail type');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (type) => {
    if (!window.confirm(`Delete detail type "${type.name}"?`)) return;
    try {
      const result = await vehicleDetailService.deleteType(type.id);
      if (result.success) loadTypes();
    } catch (err) {
      alert(err.message || 'Failed to delete detail type');
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-lg font-semibold">Vehicle Details Master</h2>
          <p className="text-xs text-gray-500 mt-1">
            The list of detail categories (Tyre, Engine, AC, etc.) available in the Vehicle Features Master.
          </p>
        </div>
        <button
          onClick={() => { resetForm(); setFormOpen(true); }}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 shrink-0"
        >
          Add Detail Type
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSubmit} className="bg-white p-4 rounded-lg shadow mb-4 space-y-3">
          <h3 className="font-medium">{editingId ? 'Edit Detail Type' : 'New Detail Type'}</h3>
          {error && <div className="bg-red-100 text-red-700 p-2 rounded text-sm">{error}</div>}
          <div>
            <label className="block text-sm font-medium text-gray-700">Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., Tyre, Engine, AC"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Optional short description"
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

      {loading ? (
        <div className="text-gray-500">Loading...</div>
      ) : types.length === 0 ? (
        <p className="text-gray-500">No detail types yet.</p>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Description</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {types.map((type) => (
                <tr key={type.id}>
                  <td className="px-4 py-2 font-medium">{type.name}</td>
                  <td className="px-4 py-2 text-gray-600">{type.description || '-'}</td>
                  <td className="px-4 py-2">
                    <span className={`px-2 py-1 text-xs rounded ${type.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                      {type.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex gap-2">
                      <button onClick={() => handleEdit(type)} className="text-blue-600 hover:underline">Edit</button>
                      <button onClick={() => handleDelete(type)} className="text-red-600 hover:underline">Delete</button>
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

export default DetailTypeManager;
