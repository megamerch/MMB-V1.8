    import React from 'react';
import { useSubscription } from '../../hooks/useSubscription';
import { getProductByPriceId } from '../../stripe-config';
import { CheckCircle, Clock, XCircle, AlertCircle, Loader2 } from 'lucide-react';

const SubscriptionStatus: React.FC = () => {
  const { subscription, loading, error } = useSubscription();

  if (error) {
    return (
      <div className="flex items-center space-x-2 text-red-600">
        <AlertCircle className="h-4 w-4" />
        <span className="text-sm">Error loading subscription</span>
      </div>
    );
  }

  if (loading || !subscription || !subscription.subscription_id) {
    return null; // Render nothing if no active subscription or still loading
  }

  const product = subscription.price_id ? getProductByPriceId(subscription.price_id) : null;
  
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'trialing':
        return <Clock className="h-4 w-4 text-blue-500" />;
      case 'past_due':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      case 'canceled':
      case 'unpaid':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-green-600';
      case 'trialing':
        return 'text-blue-600';
      case 'past_due':
        return 'text-yellow-600';
      case 'canceled':
      case 'unpaid':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  return null; // Render nothing if no active subscription or still loading
};

export default SubscriptionStatus;