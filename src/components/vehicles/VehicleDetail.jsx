import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { vehicleService, interestService, offerService } from '../../services/api';

const VehicleDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [offerAmount, setOfferAmount] = useState('');
  const [comment, setComment] = useState('');
  const [showOfferForm, setShowOfferForm] = useState(false);

  useEffect(() => {
    loadVehicle();
  }, [id]);

  const loadVehicle = async () => {
    setLoading(true);
    try {
      const result = await vehicleService.getById(id);
      if (result.success) {
        setVehicle(result.data);
      }
    } catch (err) {
      setError('Failed to load vehicle details');
    } finally {
      setLoading(false);
    }
  };

  const handleInterest = async (type) => {
    try {
      await interestService.create({ vehicle_id: id, type });
      loadVehicle();
    } catch (err) {
      alert(err.message || 'Failed to record interest');
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    try {
      await interestService.create({ vehicle_id: id, type: 'comment', comment_text: comment });
      setComment('');
      loadVehicle();
    } catch (err) {
      alert(err.message || 'Failed to post comment');
    }
  };

  const handleOffer = async (e) => {
    e.preventDefault();
    if (!offerAmount) return;
    try {
      await offerService.create({ vehicle_id: id, offer_amount: offerAmount });
      setOfferAmount('');
      setShowOfferForm(false);
      alert('Offer submitted successfully!');
    } catch (err) {
      alert(err.message || 'Failed to submit offer');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this listing? This cannot be undone from the app.')) return;
    try {
      const result = await vehicleService.delete(id);
      if (result.success) {
        navigate('/');
      }
    } catch (err) {
      alert(err.message || 'Failed to delete listing');
    }
  };

  if (loading) return <div className="text-center py-8">Loading...</div>;
  if (error) return <div className="text-center py-8 text-red-600">{error}</div>;
  if (!vehicle) return <div className="text-center py-8">Vehicle not found</div>;

  return (
    <div className="max-w-4xl mx-auto p-4">
      <div className="mb-4 flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="text-blue-600 hover:underline">
          ← Back
        </button>
        {vehicle.isOwner && (
          <div className="flex gap-2">
            <button
              onClick={() => navigate(`/edit-vehicle/${id}`)}
              className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Edit
            </button>
            <button
              onClick={handleDelete}
              className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700"
            >
              Delete
            </button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="p-6">
          <h1 className="text-2xl font-bold">{vehicle.make} {vehicle.model}</h1>
          <div className="flex items-center space-x-4 mt-2">
            <span className="text-gray-600">Year: {vehicle.year}</span>
            <span className="text-gray-600">|</span>
            {vehicle.isOwner ? (
              <button
                onClick={() => navigate(`/vehicle/${id}/viewers`)}
                className="text-blue-600 hover:underline"
              >
                Views: {vehicle.total_views || 0}
              </button>
            ) : (
              <span className="text-gray-600">Views: {vehicle.total_views || 0}</span>
            )}
            <span className={`px-2 py-1 text-xs font-medium rounded ${
              vehicle.status === 'available' ? 'bg-green-100 text-green-800' :
              vehicle.status === 'booked' ? 'bg-yellow-100 text-yellow-800' :
              'bg-red-100 text-red-800'
            }`}>
              {vehicle.status?.toUpperCase()}
            </span>
          </div>

          <div className="mt-4">
            <p className="text-3xl font-bold text-blue-600">
              ₹{new Intl.NumberFormat('en-IN').format(vehicle.price)}
            </p>
          </div>

          {(vehicle.fuel_type || vehicle.transmission || vehicle.body_type || vehicle.color ||
            vehicle.number_of_owners || vehicle.registration_state || vehicle.insurance_valid_till ||
            vehicle.registration_date || vehicle.rc_expiry_date || vehicle.fc_valid_till ||
            vehicle.insurance_provider) && (
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-4 p-4 bg-gray-50 rounded">
              {vehicle.fuel_type && (
                <div>
                  <p className="text-xs text-gray-500">Fuel Type</p>
                  <p className="font-medium">{vehicle.fuel_type}</p>
                </div>
              )}
              {vehicle.transmission && (
                <div>
                  <p className="text-xs text-gray-500">Transmission</p>
                  <p className="font-medium">{vehicle.transmission}</p>
                </div>
              )}
              {vehicle.body_type && (
                <div>
                  <p className="text-xs text-gray-500">Body Type</p>
                  <p className="font-medium">{vehicle.body_type}</p>
                </div>
              )}
              {vehicle.color && (
                <div>
                  <p className="text-xs text-gray-500">Color</p>
                  <p className="font-medium">{vehicle.color}</p>
                </div>
              )}
              {vehicle.number_of_owners && (
                <div>
                  <p className="text-xs text-gray-500">Ownership</p>
                  <p className="font-medium">{vehicle.number_of_owners}</p>
                </div>
              )}
              {vehicle.registration_state && (
                <div>
                  <p className="text-xs text-gray-500">Registration State</p>
                  <p className="font-medium">{vehicle.registration_state}</p>
                </div>
              )}
              {vehicle.registration_date && (
                <div>
                  <p className="text-xs text-gray-500">Date of Registration</p>
                  <p className="font-medium">{new Date(vehicle.registration_date).toLocaleDateString()}</p>
                </div>
              )}
              {vehicle.rc_expiry_date && (
                <div>
                  <p className="text-xs text-gray-500">RC Expiry</p>
                  <p className="font-medium">{new Date(vehicle.rc_expiry_date).toLocaleDateString()}</p>
                </div>
              )}
              {vehicle.fc_valid_till && (
                <div>
                  <p className="text-xs text-gray-500">FC Valid Till</p>
                  <p className="font-medium">{new Date(vehicle.fc_valid_till).toLocaleDateString()}</p>
                </div>
              )}
              {vehicle.insurance_provider && (
                <div>
                  <p className="text-xs text-gray-500">Insurance Provider</p>
                  <p className="font-medium">{vehicle.insurance_provider}</p>
                </div>
              )}
              {vehicle.insurance_valid_till && (
                <div>
                  <p className="text-xs text-gray-500">Insurance Valid Till</p>
                  <p className="font-medium">{new Date(vehicle.insurance_valid_till).toLocaleDateString()}</p>
                </div>
              )}
            </div>
          )}

          {vehicle.showExpanded && (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Mileage</p>
                <p className="font-medium">{vehicle.mileage || 'N/A'} km</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Category</p>
                <p className="font-medium">{vehicle.category_name || '-'}</p>
              </div>
              {vehicle.registration_number && (
                <div>
                  <p className="text-sm text-gray-500">Registration Number</p>
                  <p className="font-medium">{vehicle.registration_number}</p>
                </div>
              )}
              {vehicle.registered_owner_name && (
                <div>
                  <p className="text-sm text-gray-500">Owner Name (as on RC)</p>
                  <p className="font-medium">{vehicle.registered_owner_name}</p>
                </div>
              )}
              {vehicle.rc_number && (
                <div>
                  <p className="text-sm text-gray-500">RC Number</p>
                  <p className="font-medium">{vehicle.rc_number}</p>
                </div>
              )}
              {vehicle.chassis_number && (
                <div>
                  <p className="text-sm text-gray-500">Chassis Number</p>
                  <p className="font-medium">{vehicle.chassis_number}</p>
                </div>
              )}
              {vehicle.engine_number && (
                <div>
                  <p className="text-sm text-gray-500">Engine Number</p>
                  <p className="font-medium">{vehicle.engine_number}</p>
                </div>
              )}
              {vehicle.insurance_policy_number && (
                <div>
                  <p className="text-sm text-gray-500">Insurance Policy Number</p>
                  <p className="font-medium">{vehicle.insurance_policy_number}</p>
                </div>
              )}
              {vehicle.features && vehicle.features.length > 0 && (
                <div className="col-span-2">
                  <p className="text-sm text-gray-500 mb-1">Vehicle Features</p>
                  <div className="flex flex-wrap gap-2">
                    {vehicle.features.map((f) => (
                      <span key={f.detail_type_id} className="text-xs px-2 py-1 bg-blue-50 text-blue-700 rounded">
                        {f.detail_type_name}: {f.option_value}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div className="col-span-2">
                <p className="text-sm text-gray-500">Condition</p>
                <p className="font-medium">{vehicle.condition_notes || 'No notes'}</p>
              </div>
            </div>
          )}

          {!vehicle.showExpanded && (
            <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded">
              <p className="text-yellow-700">Mark interest to see full details</p>
            </div>
          )}
        </div>

        <div className="border-t p-6">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleInterest('like')}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              ❤️ Like
            </button>
            <button
              onClick={() => handleInterest('interest')}
              className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
            >
              ⭐ Interest
            </button>
            <button
              onClick={() => handleInterest('share')}
              className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600"
            >
              🔗 Share
            </button>
            <button
              onClick={() => setShowOfferForm(!showOfferForm)}
              className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600"
            >
              💰 Make Offer
            </button>
          </div>

          {showOfferForm && (
            <form onSubmit={handleOffer} className="mt-4 flex space-x-2">
              <input
                type="number"
                value={offerAmount}
                onChange={(e) => setOfferAmount(e.target.value)}
                placeholder="Enter offer amount"
                className="flex-1 px-3 py-2 border border-gray-300 rounded"
                required
              />
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Submit Offer
              </button>
            </form>
          )}
        </div>

        <div className="border-t p-6">
          <h3 className="font-semibold mb-4">Comments</h3>
          <form onSubmit={handleComment} className="flex space-x-2 mb-4">
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write a comment..."
              className="flex-1 px-3 py-2 border border-gray-300 rounded"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Post
            </button>
          </form>

          <div className="space-y-2">
            {vehicle.interests?.filter(i => i.type === 'comment').map((c) => (
              <div key={c.id} className="bg-gray-50 p-3 rounded">
                <p className="text-sm text-gray-600">{c.user_name}</p>
                <p>{c.comment_text}</p>
              </div>
            ))}
            {(!vehicle.interests || vehicle.interests.filter(i => i.type === 'comment').length === 0) && (
              <p className="text-gray-500 text-sm">No comments yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VehicleDetail;