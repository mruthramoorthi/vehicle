import React, { useState, useEffect } from 'react';
import { outwardService, dealerService, categoryService } from '../../services/api';
import SaleReceipt from './SaleReceipt';

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Card' },
  { value: 'upi', label: 'UPI' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'other', label: 'Other' }
];

const emptyForm = () => ({
  party_type: 'customer',
  dealer_id: '',
  customer_name: '',
  customer_mobile: '',
  category_id: '',
  sale_amount: '',
  discount: '0',
  commission: '0',
  round_off: '0',
  tax_amount: '0',
  sold_date: new Date().toISOString().slice(0, 10),
  sold_time: new Date().toTimeString().slice(0, 5),
  notes: '',
  payments: [{ method: 'cash', amount: '' }]
});

const OutwardPage = () => {
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dealers, setDealers] = useState([]);
  const [outCategories, setOutCategories] = useState([]);
  const [activeVehicle, setActiveVehicle] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showReceipt, setShowReceipt] = useState(null);

  useEffect(() => {
    loadStock();
    loadDealers();
    loadOutCategories();
  }, []);

  const loadStock = async (q) => {
    setLoading(true);
    try {
      const result = await outwardService.getStock({ q });
      if (result.success) setStock(result.data);
    } catch (err) {
      console.error('Failed to load stock:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadDealers = async () => {
    try {
      const result = await dealerService.list();
      if (result.success) setDealers(result.data);
    } catch (err) {
      console.error('Failed to load dealers:', err);
    }
  };

  const loadOutCategories = async () => {
    try {
      const result = await categoryService.list('out');
      if (result.success) setOutCategories(result.data);
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  };

  const loadHistory = async () => {
    try {
      const result = await outwardService.getHistory();
      if (result.success) setHistory(result.data);
    } catch (err) {
      console.error('Failed to load history:', err);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadStock(search);
  };

  const openOutwardForm = (vehicle) => {
    setActiveVehicle(vehicle);
    setEditingRecord(null);
    setForm({ ...emptyForm(), sale_amount: vehicle.price || '' });
    setError('');
  };

  const openEditForm = async (record) => {
    try {
      const result = await outwardService.getById(record.id);
      if (result.success) {
        const data = result.data;
        setEditingRecord(data);
        setActiveVehicle(null);
        setForm({
          party_type: data.party_type || 'customer',
          dealer_id: data.dealer_id || '',
          customer_name: data.customer_name || '',
          customer_mobile: data.customer_mobile || '',
          category_id: data.category_id || '',
          sale_amount: data.sale_amount || '',
          discount: data.discount || '0',
          commission: data.commission || '0',
          round_off: data.round_off || '0',
          tax_amount: data.tax_amount || '0',
          sold_date: data.sold_date?.slice(0, 10) || new Date().toISOString().slice(0, 10),
          sold_time: data.sold_time || new Date().toTimeString().slice(0, 5),
          notes: data.notes || '',
          payments: data.payments && data.payments.length > 0 
            ? data.payments.map(p => ({ method: p.payment_method, amount: p.amount, reference_note: p.reference_note || '' }))
            : [{ method: 'cash', amount: '' }]
        });
        setError('');
      }
    } catch (err) {
      alert('Failed to load outward record for editing');
    }
  };

  const closeForm = () => {
    setActiveVehicle(null);
    setEditingRecord(null);
    setForm(emptyForm());
    setError('');
  };

  const computeFinal = () => {
    const n = (v) => Number(v) || 0;
    return Number((n(form.sale_amount) - n(form.discount) - n(form.commission) + n(form.tax_amount) + n(form.round_off)).toFixed(2));
  };

  const paymentTotal = () => {
    return Number(form.payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0).toFixed(2));
  };

  const addPaymentRow = () => {
    setForm({ ...form, payments: [...form.payments, { method: 'cash', amount: '' }] });
  };

  const removePaymentRow = (idx) => {
    setForm({ ...form, payments: form.payments.filter((_, i) => i !== idx) });
  };

  const updatePaymentRow = (idx, field, value) => {
    const payments = form.payments.map((p, i) => (i === idx ? { ...p, [field]: value } : p));
    setForm({ ...form, payments });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const finalAmount = computeFinal();
    const payTotal = paymentTotal();

    if (!form.sale_amount) {
      setError('Sale amount is required');
      return;
    }
    if (!form.sold_date || !form.sold_time) {
      setError('Date and time of sale are required');
      return;
    }
    if (form.party_type === 'dealer' && !form.dealer_id) {
      setError('Please select a dealer');
      return;
    }
    if (form.party_type === 'customer' && (!form.customer_name.trim() || !form.customer_mobile.trim())) {
      setError('Customer name and mobile number are required');
      return;
    }
    if (form.payments.some((p) => !p.amount || Number(p.amount) <= 0)) {
      setError('Every payment row needs a valid amount');
      return;
    }
    if (Math.abs(payTotal - finalAmount) > 0.01) {
      setError(`Payment total (₹${payTotal}) must equal the final amount (₹${finalAmount})`);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        party_type: form.party_type,
        dealer_id: form.party_type === 'dealer' ? form.dealer_id : undefined,
        customer_name: form.party_type === 'customer' ? form.customer_name : undefined,
        customer_mobile: form.party_type === 'customer' ? form.customer_mobile : undefined,
        category_id: form.category_id || undefined,
        sale_amount: Number(form.sale_amount),
        discount: Number(form.discount) || 0,
        commission: Number(form.commission) || 0,
        round_off: Number(form.round_off) || 0,
        tax_amount: Number(form.tax_amount) || 0,
        sold_date: form.sold_date,
        sold_time: form.sold_time,
        notes: form.notes,
        payments: form.payments.map((p) => ({ 
          method: p.method, 
          amount: Number(p.amount),
          reference_note: p.reference_note || ''
        }))
      };

      if (editingRecord) {
        await outwardService.update(editingRecord.id, payload);
        closeForm();
        loadStock(search);
        if (showHistory) loadHistory();
      } else {
        payload.vehicle_id = activeVehicle.id;
        const result = await outwardService.create(payload);
        closeForm();
        loadStock(search);
        if (showHistory) loadHistory();
        // Open the invoice/receipt automatically right after a sale is recorded
        if (result.success && result.data?.id) {
          try {
            const receiptResult = await outwardService.getReceipt(result.data.id);
            if (receiptResult.success) {
              setShowReceipt(receiptResult.data);
            }
          } catch (receiptErr) {
            console.error('Failed to load receipt:', receiptErr);
          }
        }
      }
    } catch (err) {
      setError(err.message || `Failed to ${editingRecord ? 'update' : 'record'} outward transaction`);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (record) => {
    if (!confirm('Are you sure you want to cancel this sale record? This will revert the vehicle status to available.')) {
      return;
    }

    try {
      await outwardService.cancel(record.id);
      loadHistory();
      if (!showHistory) loadStock(search);
    } catch (err) {
      alert('Failed to cancel outward record');
    }
  };

  const handlePrintReceipt = async (record) => {
    try {
      const result = await outwardService.getReceipt(record.id);
      if (result.success) {
        setShowReceipt(result.data);
      }
    } catch (err) {
      alert('Failed to generate receipt');
    }
  };

  const toggleHistory = async () => {
    setShowHistory(!showHistory);
    if (!showHistory) {
      await loadHistory();
    }
  };

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
        <h2 className="text-lg font-semibold">Stock & Outward</h2>
        <button
          onClick={toggleHistory}
          className="px-3 py-1.5 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
        >
          {showHistory ? 'Back to Stock' : 'View Outward History'}
        </button>
      </div>

      {!showHistory && (
        <>
          <form onSubmit={handleSearchSubmit} className="flex gap-2 mb-4">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search stock by make, model, or vehicle ID..."
              className="flex-1 px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
              Search
            </button>
          </form>

          {loading ? (
            <div className="text-gray-500">Loading stock...</div>
          ) : stock.length === 0 ? (
            <p className="text-gray-500">No vehicles currently in stock.</p>
          ) : (
            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 text-left text-gray-500">
                  <tr>
                    <th className="px-4 py-2">Vehicle</th>
                    <th className="px-4 py-2">Year</th>
                    <th className="px-4 py-2">Price</th>
                    <th className="px-4 py-2">Status</th>
                    <th className="px-4 py-2">Views</th>
                    <th className="px-4 py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {stock.map((v) => (
                    <tr key={v.id}>
                      <td className="px-4 py-2 font-medium">{v.make} {v.model}</td>
                      <td className="px-4 py-2">{v.year}</td>
                      <td className="px-4 py-2">₹{new Intl.NumberFormat('en-IN').format(v.price)}</td>
                      <td className="px-4 py-2 capitalize">{v.status}</td>
                      <td className="px-4 py-2">{v.total_views || 0}</td>
                      <td className="px-4 py-2">
                        <button
                          onClick={() => openOutwardForm(v)}
                          className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700"
                        >
                          Mark Sold
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {showHistory && (
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500">
              <tr>
                <th className="px-4 py-2">Vehicle</th>
                <th className="px-4 py-2">Party</th>
                <th className="px-4 py-2">Final Amount</th>
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {history.map((h) => (
                <tr key={h.id}>
                  <td className="px-4 py-2 font-medium">{h.make} {h.model} ({h.year})</td>
                  <td className="px-4 py-2">
                    {h.party_type === 'dealer' ? h.dealer_name : h.customer_name || '-'}
                  </td>
                  <td className="px-4 py-2">₹{new Intl.NumberFormat('en-IN').format(h.final_amount)}</td>
                  <td className="px-4 py-2">{h.sold_date?.slice(0, 10)}</td>
                  <td className="px-4 py-2">
                    <div className="flex gap-1 flex-wrap">
                      <button
                        onClick={() => openEditForm(h)}
                        className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleCancel(h)}
                        className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handlePrintReceipt(h)}
                        className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                      >
                        Receipt
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {history.length === 0 && (
                <tr><td colSpan="5" className="px-4 py-4 text-center text-gray-500">No outward transactions yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Outward Form Modal */}
      {(activeVehicle || editingRecord) && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full my-8">
            <div className="p-4 border-b flex justify-between items-center">
              <h3 className="font-semibold">
                {editingRecord 
                  ? `Edit Sale Record: ${editingRecord.make} ${editingRecord.model} (${editingRecord.year})`
                  : `Mark as Sold: ${activeVehicle.make} ${activeVehicle.model} (${activeVehicle.year})`
                }
              </h3>
              <button onClick={closeForm} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 space-y-4 max-h-[75vh] overflow-y-auto">
              {error && <div className="bg-red-100 text-red-700 p-2 rounded text-sm">{error}</div>}

              {/* Party Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700">Sold To *</label>
                <div className="mt-1 flex gap-4 mb-2">
                  <label className="flex items-center gap-1 text-sm">
                    <input
                      type="radio"
                      checked={form.party_type === 'customer'}
                      onChange={() => setForm({ ...form, party_type: 'customer', dealer_id: '' })}
                    /> Customer
                  </label>
                  <label className="flex items-center gap-1 text-sm">
                    <input
                      type="radio"
                      checked={form.party_type === 'dealer'}
                      onChange={() => setForm({ ...form, party_type: 'dealer', customer_name: '', customer_mobile: '' })}
                    /> Dealer
                  </label>
                </div>

                {form.party_type === 'customer' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Customer Name *"
                      value={form.customer_name}
                      onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                      className="px-3 py-2 border border-gray-300 rounded"
                      required
                    />
                    <input
                      type="tel"
                      placeholder="Customer Mobile *"
                      value={form.customer_mobile}
                      onChange={(e) => setForm({ ...form, customer_mobile: e.target.value })}
                      className="px-3 py-2 border border-gray-300 rounded"
                      required
                    />
                  </div>
                ) : (
                  <select
                    value={form.dealer_id}
                    onChange={(e) => setForm({ ...form, dealer_id: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded"
                    required
                  >
                    <option value="">Select a dealer...</option>
                    {dealers.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                )}
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-gray-700">Category</label>
                <select
                  value={form.category_id}
                  onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded"
                >
                  <option value="">None</option>
                  {outCategories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              {/* Financial Details */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700">Sale Amount *</label>
                  <input type="number" step="0.01" value={form.sale_amount}
                    onChange={(e) => setForm({ ...form, sale_amount: e.target.value })}
                    className="mt-1 w-full px-2 py-1.5 border border-gray-300 rounded" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700">Discount</label>
                  <input type="number" step="0.01" value={form.discount}
                    onChange={(e) => setForm({ ...form, discount: e.target.value })}
                    className="mt-1 w-full px-2 py-1.5 border border-gray-300 rounded" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700">Commission</label>
                  <input type="number" step="0.01" value={form.commission}
                    onChange={(e) => setForm({ ...form, commission: e.target.value })}
                    className="mt-1 w-full px-2 py-1.5 border border-gray-300 rounded" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700">Tax Amount</label>
                  <input type="number" step="0.01" value={form.tax_amount}
                    onChange={(e) => setForm({ ...form, tax_amount: e.target.value })}
                    className="mt-1 w-full px-2 py-1.5 border border-gray-300 rounded" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700">Round Off</label>
                  <input type="number" step="0.01" value={form.round_off}
                    onChange={(e) => setForm({ ...form, round_off: e.target.value })}
                    className="mt-1 w-full px-2 py-1.5 border border-gray-300 rounded" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700">Final Amount</label>
                  <div className="mt-1 w-full px-2 py-1.5 bg-blue-50 rounded font-semibold text-blue-700">
                    ₹{computeFinal()}
                  </div>
                </div>
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Date of Sale *</label>
                  <input type="date" value={form.sold_date}
                    onChange={(e) => setForm({ ...form, sold_date: e.target.value })}
                    className="mt-1 w-full px-3 py-2 border border-gray-300 rounded" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Time of Sale *</label>
                  <input type="time" value={form.sold_time}
                    onChange={(e) => setForm({ ...form, sold_time: e.target.value })}
                    className="mt-1 w-full px-3 py-2 border border-gray-300 rounded" required />
                </div>
              </div>

              {/* Payments */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-medium text-gray-700">Payment Method(s) *</label>
                  <button type="button" onClick={addPaymentRow} className="text-sm text-blue-600 hover:underline">
                    + Add another method
                  </button>
                </div>
                <div className="space-y-2">
                  {form.payments.map((p, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <select
                        value={p.method}
                        onChange={(e) => updatePaymentRow(idx, 'method', e.target.value)}
                        className="px-2 py-1.5 border border-gray-300 rounded"
                      >
                        {PAYMENT_METHODS.map((m) => (
                          <option key={m.value} value={m.value}>{m.label}</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Amount *"
                        value={p.amount}
                        onChange={(e) => updatePaymentRow(idx, 'amount', e.target.value)}
                        className="flex-1 px-2 py-1.5 border border-gray-300 rounded"
                        required
                      />
                      <input
                        type="text"
                        placeholder="Ref Note"
                        value={p.reference_note || ''}
                        onChange={(e) => updatePaymentRow(idx, 'reference_note', e.target.value)}
                        className="flex-1 px-2 py-1.5 border border-gray-300 rounded text-sm"
                      />
                      {form.payments.length > 1 && (
                        <button type="button" onClick={() => removePaymentRow(idx)} className="text-red-500 px-2">✕</button>
                      )}
                    </div>
                  ))}
                </div>
                <p className={`text-xs mt-1 ${Math.abs(paymentTotal() - computeFinal()) > 0.01 ? 'text-red-600' : 'text-green-600'}`}>
                  Payment total: ₹{paymentTotal()} / Final amount: ₹{computeFinal()}
                </p>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700">Notes</label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded"
                  placeholder="Optional"
                />
              </div>

              <div className="flex gap-2 pt-2 border-t">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : (editingRecord ? 'Update Sale Record' : 'Confirm Sale')}
                </button>
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {showReceipt && (
        <SaleReceipt 
          data={showReceipt}
          onClose={() => setShowReceipt(null)}
        />
      )}
    </div>
  );
};

export default OutwardPage;