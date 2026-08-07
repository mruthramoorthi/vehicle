import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { vehicleService } from '../../services/api';

const VehicleCard = ({ vehicle, isOwner = false, onDeleted }) => {
  const navigate = useNavigate();

  const getStatusColor = (status) => {
    switch (status) {
      case 'available': return 'bg-green-100 text-green-800';
      case 'booked': return 'bg-yellow-100 text-yellow-800';
      case 'sold': return 'bg-red-100 text-red-800';
      case 'pending_review': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(price);
  };

  const handleViewsClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/vehicle/${vehicle.id}/viewers`);
  };

  const handleEdit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/edit-vehicle/${vehicle.id}`);
  };

  const handleDelete = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm(`Delete ${vehicle.make} ${vehicle.model}? This cannot be undone from the app.`)) return;
    try {
      const result = await vehicleService.delete(vehicle.id);
      if (result.success && onDeleted) {
        onDeleted(vehicle.id);
      }
    } catch (err) {
      alert(err.message || 'Failed to delete listing');
    }
  };

  return (
    <Link to={`/vehicle/${vehicle.id}`}>
      <div className="bg-white rounded-lg shadow hover:shadow-md transition-shadow overflow-hidden">
        <div className="relative">
          {vehicle.thumbnail ? (
            <img
              src={`/uploads/${vehicle.thumbnail}`}
              alt={`${vehicle.make} ${vehicle.model}`}
              className="w-full h-48 object-cover"
            />
          ) : (
            <div className="w-full h-48 bg-gray-200 flex items-center justify-center">
              <span className="text-gray-400">No Image</span>
            </div>
          )}
          <span className={`absolute top-2 right-2 px-2 py-1 text-xs font-medium rounded ${getStatusColor(vehicle.status)}`}>
            {vehicle.status?.replace('_', ' ').toUpperCase()}
          </span>
        </div>
        <div className="p-4">
          <h3 className="text-lg font-semibold text-gray-800 truncate">
            {vehicle.make} {vehicle.model}
          </h3>
          <div className="flex justify-between items-center mt-1">
            <span className="text-sm text-gray-500">{vehicle.year}</span>
            {isOwner ? (
              <button
                onClick={handleViewsClick}
                className="text-sm text-blue-600 hover:underline"
              >
                Views: {vehicle.total_views || 0}
              </button>
            ) : (
              <span className="text-sm text-gray-500">Views: {vehicle.total_views || 0}</span>
            )}
          </div>
          <p className="text-lg font-bold text-blue-600 mt-1">
            {formatPrice(vehicle.price)}
          </p>
          {(vehicle.fuel_type || vehicle.transmission || vehicle.mileage) && (
            <p className="text-xs text-gray-500 mt-1">
              {[vehicle.fuel_type, vehicle.transmission, vehicle.mileage ? `${vehicle.mileage} km` : null]
                .filter(Boolean)
                .join(' • ')}
            </p>
          )}
          {vehicle.category_name && (
            <span className={`text-xs px-2 py-1 rounded mt-1 inline-block ${
              vehicle.category_slug === 'exclusive' 
                ? 'bg-purple-100 text-purple-800' 
                : 'bg-gray-100 text-gray-800'
            }`}>
              {vehicle.category_name.toUpperCase()}
            </span>
          )}
          {isOwner && vehicle.status === 'pending_review' && (
            <p className="text-xs text-orange-600 mt-1">Pending Review</p>
          )}
          {isOwner && (
            <div className="mt-3 flex gap-2 pt-3 border-t">
              <button
                onClick={handleEdit}
                className="flex-1 px-3 py-1.5 text-sm bg-blue-50 text-blue-700 rounded hover:bg-blue-100"
              >
                Edit
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 px-3 py-1.5 text-sm bg-red-50 text-red-700 rounded hover:bg-red-100"
              >
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
};

export default VehicleCard;
