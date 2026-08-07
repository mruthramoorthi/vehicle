import React, { useState, useEffect } from 'react';
import { dealerService } from '../../services/api';

const DealerManager = () => {
  const [dealers, setDealers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', mobileNumbers: '', address: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadDealers();
  }, []);

  const loadDealers = async () => {
    setLoading(true);
    try {
      const result = await dealerService.list();
      if (result.success) setDealers(result.data);
    } catch (err) {
      setError(err.message || 'Failed to load dealers');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({ name: '', mobileNumbers: '', address: '' });
    setEditingId(null);
    setFormOpen(false);
  };

  const handleEdit = (dealer) => {
    setForm({ name: dealer.name, mobileNumbers: dealer.mobile_numbers, address: dealer.address || '' });
    setEditingId(dealer.id);
    setFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim()) {
      setError('Dealer name is required');
      return;
    }
    if (!form.mobileNumbers.trim()) {
      setError('At least one mobile number is required');
      return;
    }

    setSaving(true);
    try {
      const result = editingId
        ? await dealerService.update(editingId, form)
        : await dealerService.create(form);
      if (result.success) {
        resetForm();
        loadDealers();
      }
    } catch (err) {
      setError(err.message || 'Failed to save dealer');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (dealer) => {
    if (!window.confirm(`Delete dealer "${dealer.name}"?`)) return;
    try {
      const result = await dealerService.delete(dealer.id);
      if (result.success) loadDealers();
    } catch (err) {
      alert(err.message || 'Failed to delete dealer');
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Dealers</h2>
        <button
          onClick={() => { resetForm(); setFormOpen(true); }}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Add Dealer
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSubmit} className="bg-white p-4 rounded-lg shadow mb-4 space-y-3">
          <h3 className="font-medium">{editingId ? 'Edit Dealer' : 'New Dealer'}</h3>
          {error && <div className="bg-red-100 text-red-700 p-2 rounded text-sm">{error}</div>}
          <div>
            <label className="block text-sm font-medium text-gray-700">Dealer Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Mobile Number(s)</label>
            <input
              type="text"
              value={form.mobileNumbers}
              onChange={(e) => setForm({ ...form, mobileNumbers: e.target.value })}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="9876543210, 9123456780"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Separate multiple numbers with commas</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Optional"
            />
          </div>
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
        <div className="text-gray-500">Loading dealers...</div>
      ) : dealers.length === 0 ? (
        <p className="text-gray-500">No dealers yet.</p>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Mobile Number(s)</th>
                <th className="px-4 py-2">Address</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {dealers.map((dealer) => (
                <tr key={dealer.id}>
                  <td className="px-4 py-2 font-medium">{dealer.name}</td>
                  <td className="px-4 py-2 text-gray-600">{dealer.mobile_numbers}</td>
                  <td className="px-4 py-2 text-gray-600">{dealer.address || '-'}</td>
                  <td className="px-4 py-2">
                    <div className="flex gap-2">
                      <button onClick={() => handleEdit(dealer)} className="text-blue-600 hover:underline">Edit</button>
                      <button onClick={() => handleDelete(dealer)} className="text-red-600 hover:underline">Delete</button>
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

export default DealerManager;
