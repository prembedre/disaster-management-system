import React from 'react';
import { useNotifications } from '../../hooks/useNotifications';

const AlertCenter: React.FC = () => {
  const { notifications, dismissNotification } = useNotifications();

  if (!notifications || notifications.length === 0) return null;

  const typeConfig = {
    info: 'bg-blue-50 border-blue-200 text-blue-800',
    success: 'bg-green-50 border-green-200 text-green-800',
    warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    error: 'bg-red-50 border-red-200 text-red-800',
  };

  return (
    <div className="space-y-2">
      <h3 className="font-bold text-lg mb-2">Live Alerts</h3>
      {notifications.map((alert) => (
        <div 
          key={alert.id}
          className={`flex justify-between items-start p-4 border rounded-lg ${typeConfig[alert.type]}`}
        >
          <div>
            <span className="font-bold">{alert.title}: </span>
            <span>{alert.message}</span>
          </div>
          <button 
            onClick={() => dismissNotification(alert.id)}
            className="text-gray-500 hover:text-gray-700 ml-4 font-bold"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
};

export default AlertCenter;
