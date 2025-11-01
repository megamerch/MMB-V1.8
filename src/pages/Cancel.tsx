import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { XCircle, ArrowLeft, ShoppingCart } from 'lucide-react';
import { useOrderAutoSave } from '../utils/orderAutoSave';

const Cancel: React.FC = () => {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('order_id');
  const { hasUnsavedData } = useOrderAutoSave();

  // Determine where to navigate back to
  const getBackToOrdersLink = () => {
    // If there's saved order data or an order ID, go back to order form
    if (hasUnsavedData() || orderId) {
      return '/';
    }
    // Otherwise go to order list
    return '/orders';
  };

  const getBackButtonText = () => {
    if (hasUnsavedData() || orderId) {
      return 'Back to Order Form';
    }
    return 'Back to Orders';
  };

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
        <div className="max-w-md w-full text-center">
          <div className="mb-8">
            <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
              <XCircle className="h-8 w-8 text-red-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Payment Cancelled</h1>
            <p className="text-gray-600">
              Your payment was cancelled. No charges have been made to your account.
            </p>
          </div>

          <div className="space-y-4">
            <Link
              to="/"
              className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-gray-900 text-white rounded-md hover:bg-gray-800 transition-colors font-medium"
            >
              <ShoppingCart className="h-4 w-4" />
              <span>Continue Shopping</span>
            </Link>

            <Link
              to="/"
              className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors font-medium"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>New Order</span>
            </Link>
          </div>

          <div className="mt-8 p-4 bg-yellow-50 rounded-lg">
            <h3 className="font-medium text-yellow-900 mb-2">Need Help?</h3>
            <p className="text-sm text-yellow-800">
              If you experienced any issues during checkout, please contact our support team.
              We're here to help you complete your purchase.
            </p>
          </div>
        </div>
      </div>
  );
};

export default Cancel;