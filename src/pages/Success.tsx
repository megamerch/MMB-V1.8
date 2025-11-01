import React, { useEffect, useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle, Package, ArrowRight, Plus, Download, Calendar, FileText } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { products } from '../stripe-config';

interface OrderItem {
  id: string;
  artwork_file_name: string;
  number_of_sheets: number;
  total_price: number;
}

interface Order {
  id: string;
  order_number: string;
  total_amount: number;
  created_at: string;
  order_items: OrderItem[];
}

const Success: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const sessionId = searchParams.get('session_id');
  const orderId = searchParams.get('order_id');
  const productId = searchParams.get('product_id');
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<Order | null>(null);
  const [purchasedProduct, setPurchasedProduct] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (orderId) {
      processCompletedOrder();
    } else if (productId) {
      // Handle direct product purchase
      const product = products.find(p => p.id === productId);
      setPurchasedProduct(product);
      setTimeout(() => setLoading(false), 1500);
    } else {
      // Fallback for old success URLs without order_id
      setTimeout(() => setLoading(false), 1500);
    }
  }, [orderId, productId]);

  // Redirect to order history after payment confirmation
  useEffect(() => {
    if (order && !loading && orderId) {
      const timer = setTimeout(() => {
        navigate('/orders');
      }, 3000); // Redirect after 3 seconds
      return () => clearTimeout(timer);
    }
  }, [order, loading, orderId, navigate]);

  const processCompletedOrder = async () => {
    try {
      console.log('🎉 Processing completed payment for order:', orderId);
      
      // Wait for profile to be loaded if not available yet
      if (!profile) {
        console.log('⏳ Waiting for user profile to load...');
        setTimeout(() => {
          if (profile) {
            processCompletedOrder();
          } else {
            console.error('❌ Profile not loaded after timeout');
            setError('Unable to load user profile. Please check your order in the Order History.');
            setLoading(false);
          }
        }, 2000);
        return;
      }
      
      // Update order status to completed
      console.log('📝 Updating order status to completed...');
      const { error: updateError } = await supabase
        .from('orders')
        .update({ 
          status: 'completed',
          payment_intent_id: sessionId,
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId)
        .eq('user_id', profile?.id);

      if (updateError) {
        console.error('❌ Failed to update order status:', updateError);
        // Don't throw error immediately, try to fetch order anyway
        console.log('⚠️ Continuing despite update error, order may already be completed');
      }

      if (!updateError) {
        console.log('✅ Order status updated to completed');
      }

      // Fetch the completed order details
      console.log('📊 Fetching order details...');
      const { data: orderData, error: fetchError } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (*)
        `)
        .eq('id', orderId)
        .eq('user_id', profile?.id)
        .single();

      if (fetchError) {
        console.error('❌ Failed to fetch order details:', fetchError);
        // If we can't fetch the order, show a success message anyway
        console.log('⚠️ Order processing completed but details unavailable');
        setError('Payment successful! Your order has been processed. You can view it in your Order History.');
        setLoading(false);
        return;
      }

      console.log('✅ Order details fetched:', orderData);
      setOrder(orderData);

    } catch (err: any) {
      console.error('❌ Error processing completed order:', err);
      
      // Provide more helpful error messages
      if (err.message?.includes('JWT')) {
        setError('Session expired. Your payment was successful! Please sign in again to view your order.');
      } else if (err.message?.includes('not found')) {
        setError('Payment successful! Your order is being processed. You can view it in your Order History.');
      } else {
        setError('Payment successful! There was an issue loading order details, but your order has been processed.');
      }
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (amount: number, currency: string = 'GBP') => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Processing your payment...</p>
            <p className="text-sm text-gray-500 mt-2">Please wait while we confirm your order</p>
          </div>
        </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
          <div className="max-w-md w-full text-center">
            <div className="mb-8">
              <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                <Package className="h-8 w-8 text-red-600" />
              </div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Processing Error</h1>
              <p className="text-red-600 mb-4">{error}</p>
            </div>
            <div className="space-y-4">
              <Link
                to="/orders"
                className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-medium"
              >
                <Package className="h-4 w-4" />
                <span>View Orders</span>
              </Link>
            </div>
          </div>
        </div>
    );
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
        <div className="max-w-2xl w-full">
          {/* Success Header */}
          <div className="text-center mb-8">
            <div className="mx-auto w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
              <CheckCircle className="h-12 w-12 text-green-600" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-3">Payment Successful!</h1>
            <p className="text-xl text-gray-600">
              {order ? 'Thank you for your order. Your DTF transfers are being processed.' :
               purchasedProduct ? `Thank you for purchasing ${purchasedProduct.name}!` :
               'Thank you for your purchase!'}
            </p>
          </div>

          {/* Product Purchase Details */}
          {purchasedProduct && !order && (
            <div className="bg-white shadow-lg rounded-lg border border-gray-200 mb-8">
              <div className="px-6 py-4 bg-green-50 border-b border-green-200">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-green-900">Product Purchased</h3>
                    <p className="text-green-700">{purchasedProduct.name}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-green-900">
                      {formatPrice(purchasedProduct.price)}
                    </div>
                    <div className="text-sm text-green-700">
                      {new Date().toLocaleDateString('en-GB')}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6">
                <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                    <Package className="h-6 w-6 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">{purchasedProduct.name}</div>
                    <div className="text-sm text-gray-600">{purchasedProduct.description}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-gray-900">{formatPrice(purchasedProduct.price)}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Order Details Card */}
          {order && (
            <div className="bg-white shadow-lg rounded-lg border border-gray-200 mb-8">
              <div className="px-6 py-4 bg-green-50 border-b border-green-200">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-green-900">Order Confirmed</h3>
                    <p className="text-green-700">Order #{order.order_number}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-green-900">
                      {formatPrice(order.total_amount)}
                    </div>
                    <div className="text-sm text-green-700">
                      {new Date(order.created_at).toLocaleDateString('en-GB')}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6">
                <h4 className="font-semibold text-gray-900 mb-4 flex items-center">
                  <FileText className="h-4 w-4 mr-2" />
                  Order Items ({order.order_items.length})
                </h4>
                <div className="space-y-3">
                  {order.order_items.map((item, index) => (
                    <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-blue-600">{index + 1}</span>
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">{item.artwork_file_name}</div>
                          <div className="text-sm text-gray-600">{item.number_of_sheets} sheets</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium text-gray-900">{formatPrice(item.total_price)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Session ID (for reference) */}
          {sessionId && (
            <div className="bg-gray-50 rounded-lg p-4 mb-8">
              <h4 className="font-medium text-gray-900 mb-2">Payment Reference</h4>
              <p className="text-sm text-gray-600 font-mono break-all">
                Session ID: {sessionId}
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            <button
              onClick={() => navigate(order ? '/' : '/products')}
              className="flex items-center justify-center space-x-2 px-6 py-4 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors font-medium text-lg"
            >
              <Plus className="h-5 w-5" />
              <span>{order ? 'Place New Order' : 'Browse Products'}</span>
            </button>

            <Link
              to={order ? "/orders" : "/products"}
              className="flex items-center justify-center space-x-2 px-6 py-4 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium text-lg"
            >
              <Package className="h-5 w-5" />
              <span>{order ? 'View Order History' : 'View All Products'}</span>
            </Link>
          </div>

          {/* What's Next Section */}
          {order && (
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                <Calendar className="h-5 w-5 mr-2" />
                What Happens Next?
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="text-center">
                  <div className="w-8 h-8 bg-gray-900 text-white rounded-full flex items-center justify-center mx-auto mb-2 font-bold">
                    1
                  </div>
                  <div className="font-medium text-gray-900">Order Processing</div>
                  <div className="text-gray-700">Your files are being prepared for printing</div>
                </div>
                <div className="text-center">
                  <div className="w-8 h-8 bg-gray-900 text-white rounded-full flex items-center justify-center mx-auto mb-2 font-bold">
                    2
                  </div>
                  <div className="font-medium text-gray-900">Production</div>
                  <div className="text-gray-700">High-quality DTF transfers are printed</div>
                </div>
                <div className="text-center">
                  <div className="w-8 h-8 bg-gray-900 text-white rounded-full flex items-center justify-center mx-auto mb-2 font-bold">
                    3
                  </div>
                  <div className="font-medium text-gray-900">Delivery</div>
                  <div className="text-gray-700">Fast DPD delivery across UK Mainland</div>
                </div>
              </div>
              <div className="mt-6 p-4 bg-white rounded-lg">
                <div className="flex items-center space-x-2 text-gray-800">
                  <CheckCircle className="h-4 w-4" />
                  <span className="font-medium">You'll receive an email confirmation shortly</span>
                </div>
                <div className="flex items-center space-x-2 text-gray-800 mt-1">
                  <CheckCircle className="h-4 w-4" />
                  <span className="font-medium">Track your order status in the Order History section</span>
                </div>
              </div>
            </div>
          )}

          {/* Product Purchase Next Steps */}
          {purchasedProduct && !order && (
            <div className="bg-green-50 rounded-lg p-6">
              <h3 className="font-semibold text-green-900 mb-4 flex items-center">
                <CheckCircle className="h-5 w-5 mr-2" />
                Purchase Complete
              </h3>
              <div className="space-y-3 text-sm text-green-800">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4" />
                  <span>Payment processed successfully</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4" />
                  <span>You can now create orders using this product</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4" />
                  <span>Upload your artwork and specify quantities in the order form</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
  );
};

export default Success;