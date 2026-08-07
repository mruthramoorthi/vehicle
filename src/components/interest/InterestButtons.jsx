import React, { useState } from 'react';
import { interestService } from '../../services/api';

const InterestButtons = ({ vehicleId, onUpdate }) => {
  const [loading, setLoading] = useState(false);

  const handleInterest = async (type) => {
    setLoading(true);
    try {
      await interestService.create({ vehicle_id: vehicleId, type });
      if (onUpdate) onUpdate();
    } catch (error) {
      alert(error.message || 'Failed to record interest');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <button
        onClick={() => handleInterest('like')}
        disabled={loading}
        className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
      >
        ❤️ Like
      </button>
      <button
        onClick={() => handleInterest('interest')}
        disabled={loading}
        className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
      >
        ⭐ Interest
      </button>
      <button
        onClick={() => handleInterest('share')}
        disabled={loading}
        className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 disabled:opacity-50"
      >
        🔗 Share
      </button>
    </div>
  );
};

export default InterestButtons;