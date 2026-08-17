import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { vehicleService, categoryService } from '../../services/api';

const FUEL_TYPES = ['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid'];
const TRANSMISSIONS = ['Manual', 'Automatic'];
const BODY_TYPES = ['Hatchback', 'Sedan', 'SUV', 'MUV', 'Coupe', 'Convertible', 'Pickup', 'Van'];
const OWNER_COUNTS = ['1st Owner', '2nd Owner', '3rd Owner', '4th Owner or more'];

const emptyFormData = () => ({
  make: '',
  model: '',
  year: new Date().getFullYear(),
  price: '',
  category_id: '',
  condition_notes: '',
  mileage: '',
  fuel_type: '',
  transmission: '',
  body_type: '',
  number_of_owners: '',
  color: '',
  registration_number: '',
  registration_state: '',
  insurance_valid_till: '',
  registration_date: '',
  registered_owner_name: '',
  rc_number: '',
  rc_expiry_date: '',
  fc_valid_till: '',
  insurance_provider: '',
  insurance_policy_number: '',
  chassis_number: '',
  engine_number: ''
});

const VehicleForm = ({ user }) => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const [formData, setFormData] = useState(emptyFormData());
  const [categories, setCategories] = useState([]);
  const [existingThumbnail, setExistingThumbnail] = useState(null);
  const [sampleImage, setSampleImage] = useState(null);
  const [extraImages, setExtraImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(isEditMode);
  const [error, setError] = useState('');

  useEffect(() => {
    loadCategories();
    if (isEditMode) {
      loadVehicle();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadCategories = async () => {
    try {
      const result = await categoryService.list('in');
      if (result.success) {
        setCategories(result.data);
        // Default the category field to the first option when creating new
        if (!isEditMode && result.data.length > 0) {
          setFormData((prev) => ({ ...prev, category_id: prev.category_id || result.data[0].id }));
        }
      }
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  };

  const dateOnly = (value) => (value ? String(value).slice(0, 10) : '');

  const loadVehicle = async () => {
    setPageLoading(true);
    try {
      const result = await vehicleService.getById(id);
      if (result.success) {
        const v = result.data;
        if (!v.isOwner) {
          setError('You are not the owner of this listing');
          return;
        }
        setFormData({
          make: v.make || '',
          model: v.model || '',
          year: v.year || new Date().getFullYear(),
          price: v.price || '',
          category_id: v.category_id || '',
          condition_notes: v.condition_notes || '',
          mileage: v.mileage || '',
          fuel_type: v.fuel_type || '',
          transmission: v.transmission || '',
          body_type: v.body_type || '',
          number_of_owners: v.number_of_owners || '',
          color: v.color || '',
          registration_number: v.registration_number || '',
          registration_state: v.registration_state || '',
          insurance_valid_till: dateOnly(v.insurance_valid_till),
          registration_date: dateOnly(v.registration_date),
          registered_owner_name: v.registered_owner_name || '',
          rc_number: v.rc_number || '',
          rc_expiry_date: dateOnly(v.rc_expiry_date),
          fc_valid_till: dateOnly(v.fc_valid_till),
          insurance_provider: v.insurance_provider || '',
          insurance_policy_number: v.insurance_policy_number || '',
          chassis_number: v.chassis_number || '',
          engine_number: v.engine_number || ''
        });
        setExistingThumbnail(v.sample_image);
      }
    } catch (err) {
      setError(err.message || 'Failed to load listing');
    } finally {
      setPageLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSampleImage(file);
    }
  };

  const handleExtraImagesChange = (e) => {
    setExtraImages(Array.from(e.target.files));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!isEditMode && !sampleImage) {
      setError('Sample image is required');
      setLoading(false);
      return;
    }

    const formDataObj = new FormData();
    Object.keys(formData).forEach(key => {
      formDataObj.append(key, formData[key]);
    });
    if (sampleImage) {
      formDataObj.append('sampleImage', sampleImage);
    }
    extraImages.forEach(file => {
      formDataObj.append('extraImages', file);
    });

    try {
      const result = isEditMode
        ? await vehicleService.update(id, formDataObj)
        : await vehicleService.create(formDataObj);
      if (result.success) {
        navigate(isEditMode ? `/vehicle/${id}` : '/');
      }
    } catch (err) {
      setError(err.message || `Failed to ${isEditMode ? 'update' : 'create'} listing`);
    } finally {
      setLoading(false);
    }
  };

  if (pageLoading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto bg-white p-6 rounded-lg shadow">
      <h2 className="text-xl font-bold mb-4">
        {isEditMode ? 'Edit Vehicle Listing' : 'Add New Vehicle Listing'}
      </h2>
      
      {error && (
        <div className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Company / Make</label>
            <input
              type="text"
              name="make"
              required
              value={formData.make}
              onChange={handleChange}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., Toyota"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Model</label>
            <input
              type="text"
              name="model"
              required
              value={formData.model}
              onChange={handleChange}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., Camry"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Year of Manufacture</label>
            <input
              type="number"
              name="year"
              required
              min="1900"
              max={new Date().getFullYear() + 1}
              value={formData.year}
              onChange={handleChange}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Price (₹)</label>
            <input
              type="number"
              name="price"
              required
              min="0"
              step="1000"
              value={formData.price}
              onChange={handleChange}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="25000"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Category</label>
          <select
            name="category_id"
            required
            value={formData.category_id}
            onChange={handleChange}
            className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {categories.length === 0 && <option value="">No categories available</option>}
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>

        <div className="pt-2 border-t">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Vehicle Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Mileage (km driven)</label>
              <input
                type="number"
                name="mileage"
                min="0"
                value={formData.mileage}
                onChange={handleChange}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Fuel Type</label>
              <select
                name="fuel_type"
                value={formData.fuel_type}
                onChange={handleChange}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select...</option>
                {FUEL_TYPES.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Transmission</label>
              <select
                name="transmission"
                value={formData.transmission}
                onChange={handleChange}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select...</option>
                {TRANSMISSIONS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Body Type</label>
              <select
                name="body_type"
                value={formData.body_type}
                onChange={handleChange}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select...</option>
                {BODY_TYPES.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Ownership</label>
              <select
                name="number_of_owners"
                value={formData.number_of_owners}
                onChange={handleChange}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select...</option>
                {OWNER_COUNTS.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Color</label>
              <input
                type="text"
                name="color"
                value={formData.color}
                onChange={handleChange}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., White"
              />
            </div>
          </div>
        </div>

        <div className="pt-2 border-t">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Registration &amp; RC</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Registration Number</label>
              <input
                type="text"
                name="registration_number"
                value={formData.registration_number}
                onChange={handleChange}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., TN 37 AB 1234"
              />
              <p className="text-xs text-gray-500 mt-1">Only shown to interested customers</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Registration State</label>
              <input
                type="text"
                name="registration_state"
                value={formData.registration_state}
                onChange={handleChange}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Tamil Nadu"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Date of Registration</label>
              <input
                type="date"
                name="registration_date"
                value={formData.registration_date}
                onChange={handleChange}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Owner Name (as on RC)</label>
              <input
                type="text"
                name="registered_owner_name"
                value={formData.registered_owner_name}
                onChange={handleChange}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">Only shown to interested customers</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">RC Number</label>
              <input
                type="text"
                name="rc_number"
                value={formData.rc_number}
                onChange={handleChange}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">Only shown to interested customers</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">RC Expiry Date</label>
              <input
                type="date"
                name="rc_expiry_date"
                value={formData.rc_expiry_date}
                onChange={handleChange}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">FC Valid Till</label>
              <input
                type="date"
                name="fc_valid_till"
                value={formData.fc_valid_till}
                onChange={handleChange}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Chassis Number</label>
              <input
                type="text"
                name="chassis_number"
                value={formData.chassis_number}
                onChange={handleChange}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">Only shown to interested customers</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Engine Number</label>
              <input
                type="text"
                name="engine_number"
                value={formData.engine_number}
                onChange={handleChange}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">Only shown to interested customers</p>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Insurance</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Insurance Provider</label>
              <input
                type="text"
                name="insurance_provider"
                value={formData.insurance_provider}
                onChange={handleChange}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., ICICI Lombard"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Policy Number</label>
              <input
                type="text"
                name="insurance_policy_number"
                value={formData.insurance_policy_number}
                onChange={handleChange}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">Only shown to interested customers</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Insurance Valid Till</label>
              <input
                type="date"
                name="insurance_valid_till"
                value={formData.insurance_valid_till}
                onChange={handleChange}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Condition Notes</label>
          <textarea
            name="condition_notes"
            rows="3"
            value={formData.condition_notes}
            onChange={handleChange}
            className="mt-1 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Describe the condition of the vehicle"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Sample Image {!isEditMode && <span className="text-red-500">*</span>}
          </label>
          {isEditMode && existingThumbnail && (
            <img
              src={`/uploads/${existingThumbnail}`}
              alt="Current thumbnail"
              className="w-32 h-24 object-cover rounded my-2 border"
            />
          )}
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="mt-1 w-full"
            required={!isEditMode}
          />
          <p className="text-xs text-gray-500 mt-1">
            {isEditMode
              ? 'Leave empty to keep the current thumbnail'
              : 'This image will be shown as the thumbnail'}
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Extra Images</label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleExtraImagesChange}
            className="mt-1 w-full"
          />
          <p className="text-xs text-gray-500 mt-1">Optional additional images (up to 10)</p>
        </div>

        <div className="flex space-x-4 pt-4">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Saving...' : isEditMode ? 'Save Changes' : 'Submit Listing'}
          </button>
          <button
            type="button"
            onClick={() => navigate(isEditMode ? `/vehicle/${id}` : '/')}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default VehicleForm;
