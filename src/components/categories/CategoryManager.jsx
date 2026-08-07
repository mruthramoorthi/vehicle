import React, { useState, useEffect } from 'react';
import { categoryService } from '../../services/api';

const CategoryManager = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', is_active: true, type: 'in' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const result = await categoryService.listAll();
      if (result.success) setCategories(result.data);
    } catch (err) {
      setError(err.message || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({ name: '', description: '', is_active: true, type: 'in' });
    setEditingId(null);
    setFormOpen(false);
  };

  const handleEdit = (cat) => {
    setForm({
      name: cat.name,
      description: cat.description || '',
      is_active: !!cat.is_active,
      type: cat.type || 'in'
    });
    setEditingId(cat.id);
    setFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name || form.name.trim().length < 2) {
      setError('Category name must be at least 2 characters');
      return;
    }

    setSaving(true);
    try {
      const result = editingId
        ? await categoryService.update(editingId, form)
        : await categoryService.create(form);
      if (result.success) {
        resetForm();
        loadCategories();
      }
    } catch (err) {
      setError(err.message || 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      const result = await categoryService.delete(cat.id);
      if (result.success) {
        loadCategories();
      }
    } catch (err) {
      alert(err.message || 'Failed to delete category');
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-lg font-semibold">Vehicle Categories</h2>
          <p className="text-xs text-gray-500 mt-1">
            "Add Vehicle" categories show on the listing form. "Outward" categories show when marking a vehicle sold/scrap.
          </p>
        </div>
        <button
          onClick={() => { resetForm(); setFormOpen(true); }}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 shrink-0"
        >
          Add Category
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSubmit} className="bg-white p-4 rounded-lg shadow mb-4 space-y-3">
          <h3 className="font-medium">{editingId ? 'Edit Category' : 'New Category'}</h3>
          {error && <div className="bg-red-100 text-red-700 p-2 rounded text-sm">{error}</div>}
          <div>
            <label className="block text-sm font-medium text-gray-700">Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., Luxury"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Used on</label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="in">Add Vehicle (Inward)</option>
              <option value="out">Outward (Sold / Scrap)</option>
            </select>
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
            Active (visible in the relevant dropdown)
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
        <div className="text-gray-500">Loading categories...</div>
      ) : categories.length === 0 ? (
        <p className="text-gray-500">No categories yet.</p>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Used on</th>
                <th className="px-4 py-2">Description</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td className="px-4 py-2 font-medium">{cat.name}</td>
                  <td className="px-4 py-2">
                    <span className={`px-2 py-1 text-xs rounded ${cat.type === 'out' ? 'bg-orange-100 text-orange-800' : 'bg-blue-100 text-blue-800'}`}>
                      {cat.type === 'out' ? 'Outward' : 'Add Vehicle'}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-gray-600">{cat.description || '-'}</td>
                  <td className="px-4 py-2">
                    <span className={`px-2 py-1 text-xs rounded ${cat.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                      {cat.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex gap-2">
                      <button onClick={() => handleEdit(cat)} className="text-blue-600 hover:underline">Edit</button>
                      <button onClick={() => handleDelete(cat)} className="text-red-600 hover:underline">Delete</button>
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

export default CategoryManager;
