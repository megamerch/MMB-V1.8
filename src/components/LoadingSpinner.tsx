import React from 'react';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  fullScreen?: boolean;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ size = 'lg', fullScreen = false }) => {
  const sizeClasses = {
    sm: 'h-12 w-12',
    md: 'h-24 w-24',
    lg: 'h-32 w-32'
  };

  const spinner = (
    <div className="flex flex-col items-center justify-center space-y-4">
      <div className={`${sizeClasses[size]} relative`}>
        <img
          src="https://megamerchbranding.co.uk/cdn/shop/files/Mega_Merch_Branding_Logo.png?v=1731922319&width=300"
          alt="Loading"
          className="w-full h-full object-contain animate-pulse"
        />
        <div className="absolute inset-0 border-4 border-green-200 border-t-green-600 rounded-full animate-spin"></div>
      </div>
      {fullScreen && (
        <p className="text-gray-600 font-medium">Loading...</p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        {spinner}
      </div>
    );
  }

  return spinner;
};

export default LoadingSpinner;
