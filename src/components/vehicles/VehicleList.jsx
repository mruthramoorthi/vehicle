import React from 'react';
import VehicleCard from './VehicleCard';

const VehicleList = ({ vehicles, loading, isOwner = false, onDeleted }) => {
  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-gray-500">Loading vehicles...</div>
      </div>
    );
  }

  if (!vehicles || vehicles.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-gray-500">No vehicles found</div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {vehicles.map((vehicle) => (
        <VehicleCard key={vehicle.id} vehicle={vehicle} isOwner={isOwner} onDeleted={onDeleted} />
      ))}
    </div>
  );
};

export default VehicleList;
