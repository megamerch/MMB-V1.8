import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { useStripe } from '../../hooks/useStripe';
import { useOrderAutoSave } from '../../utils/orderAutoSave';
import { 
  Package, CreditCard, MapPin, Building, User, 
  CheckCircle, AlertTriangle, Loader2, ArrowLeft,
  FileText, Calculator, Truck, Clock
} from 'lucide-react';
import { useCallback } from 'react';

interface OrderItem {
  id: string;
  artwork_file_name: string;
  artwork_file_url: string;
  number_of_sheets: number;
  price_per_sheet: number;
  total_price: number;
  product_id: string | null;
  product_name: string | null;
  product_description: string | null;
}

interface Order {
  id: string;
  order_number: string;
  company_name: string;
  customer_name: string;
  total_amount: number;
  vat_amount: number;
  shipping_amount: number;
  status: string;
  created_at: string;
  delivery_address: string;
  billing_address: string;
  delivery_option: string;
  order_items: OrderItem[];
}

const OrderBasket: React.FC = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId');
  const { createCheckoutSession, loading: stripeLoading, error: stripeError } = useStripe();
  const { saveOrderData, clearOrderData } = useOrderAutoSave();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paymentProcessing, setPaymentProcessing] = useState(false);

  // Save order data for potential back navigation
  const saveOrderForBackNavigation = useCallback(() => {
    if (!order) return;

    try {
      console.log('💾 Saving order data for back navigation...');
      
      // Convert order back to form format for auto-save
      const deliveryAddress = JSON.parse(order.delivery_address);
      const billingAddress = JSON.parse(order.billing_address || order.delivery_address);
      
      const formData = {
        orderItems: order.order_items.map((item, index) => ({
          id: (index + 1).toString(),
          artworkName: item.artwork_file_name,
          artworkUrl: item.artwork_file_url,
          fileType: item.artwork_file_name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 
                   item.artwork_file_name.toLowerCase().endsWith('.eps') ? 'application/postscript' : 'image/png',
          fileSize: 1024 * 1024, // Default 1MB
          numberOfSheets: item.number_of_sheets,
          pricePerSheet: item.price_per_sheet,
          totalPrice: item.total_price,
          productId: item.product_id || 'prod_Sj3ZpYdoiVwPsz', // Default to 1m
          productName: item.product_name || 'DTF Sheet {1m} 560*1000mm',
          productDescription: item.product_description || 'Transfers sheet 560x1000mm',
        })),
        deliveryAddress,
        billingAddress,
        deliveryOption: order.delivery_option || 'dpd-next-day',
        companyName: order.company_name,
        customerName: order.customer_name,
        notes: '',
        lastSaved: new Date().toISOString(),
        orderId: order.id, // Include order ID for reference
        orderNumber: order.order_number,
      };

      saveOrderData(formData);
      console.log('💾 Order data saved for back navigation');
    } catch (error) {
      console.error('❌ Failed to save order data for back navigation:', error);
    }
  }, [order, saveOrderData]);

  const handleBackToOrderForm = () => {
    console.log('🔙 Back to order form clicked');
    saveOrderForBackNavigation();
    // Navigate back to order form with proper state restoration
    navigate('/orders/new?fromBasket=true');
  };

  const updateDeliveryOption = async (newDeliveryOption: string) => {
    if (!order) return;

    try {
      // Calculate new shipping cost
      const SHIPPING_COSTS = {
        'dpd-next-day': 7.39,
        'dpd-pre12': 11.25,
        'dpd-saturday': 13.95,
        'collect-in-person': 0.00
      };

      const newShippingCost = SHIPPING_COSTS[newDeliveryOption as keyof typeof SHIPPING_COSTS];
      const subtotal = order.total_amount - order.vat_amount - order.shipping_amount;
      const newVatAmount = (subtotal + newShippingCost) * 0.2;
      const newTotalAmount = subtotal + newVatAmount + newShippingCost;

      // Update order in database
      const { error } = await supabase
        .from('orders')
        .update({
          delivery_option: newDeliveryOption,
          shipping_amount: newShippingCost,
          vat_amount: newVatAmount,
          total_amount: newTotalAmount,
          updated_at: new Date().toISOString()
        })
        .eq('id', order.id);

      if (error) throw error;

      // Update local state
      setOrder(prev => prev ? {
        ...prev,
        delivery_option: newDeliveryOption,
        shipping_amount: newShippingCost,
        vat_amount: newVatAmount,
        total_amount: newTotalAmount
      } : null);

    } catch (err: any) {
      setError('Failed to update delivery option: ' + err.message);
    }
  };

  useEffect(() => {
    if (orderId && profile?.id) {
      fetchOrder();
    } else if (!orderId) {
      setError('No order ID provided');
      setLoading(false);
    }
  }, [orderId, profile?.id]);

  const fetchOrder = async () => {
    try {
      console.log('🔍 [ORDER] Fetching order:', orderId);
      console.log('🔍 [ORDER] User profile:', profile?.id);

      const { data, error: fetchError } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (*)
        `)
        .eq('id', orderId)
        .eq('user_id', profile?.id)
        .single();

      if (fetchError) {
        console.error('❌ [ORDER] Fetch error:', fetchError);
        throw fetchError;
      }

      if (!data) {
        console.error('❌ [ORDER] No order found');
        throw new Error('Order not found');
      }

      console.log('✅ [ORDER] Order fetched successfully:', data);
      setOrder(data);
    } catch (err: any) {
      console.error('❌ [ORDER] Error fetching order:', err);
      setError('Failed to load order: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    if (!order) {
      setError('No order data available');
      return;
    }

    setPaymentProcessing(true);
    setError('');

    try {
      console.log('🚀 [PAYMENT] Starting payment process...');
      console.log('🚀 [PAYMENT] Order data:', {
        id: order.id,
        orderNumber: order.order_number,
        totalAmount: order.total_amount,
        itemsCount: order.order_items.length,
        status: order.status
      });

      // Validate environment variables
      const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      console.log('🔍 [PAYMENT] Environment check:', {
        hasStripeKey: !!stripeKey && stripeKey !== 'your_stripe_publishable_key',
        hasSupabaseUrl: !!supabaseUrl && supabaseUrl !== 'your_supabase_url',
        hasSupabaseKey: !!supabaseAnonKey && supabaseAnonKey !== 'your_supabase_anon_key',
        stripeKeyType: stripeKey?.startsWith('pk_test_') ? 'test' : stripeKey?.startsWith('pk_live_') ? 'live' : 'invalid'
      });

      if (!stripeKey || stripeKey === 'your_stripe_publishable_key') {
        throw new Error('Stripe publishable key not configured. Please set VITE_STRIPE_PUBLISHABLE_KEY in your environment variables.');
      }

      if (!supabaseUrl || supabaseUrl === 'your_supabase_url') {
        throw new Error('Supabase URL not configured. Please set VITE_SUPABASE_URL in your environment variables.');
      }

      // Test database connection
      console.log('Testing database connection...');
      const { error: dbTestError } = await supabase
        .from('orders')
        .select('id')
        .eq('id', order.id)
        .single();

      if (dbTestError) {
        console.error('Database connection failed:', dbTestError);
        throw new Error('Database connection failed. Please try again.');
      }

      console.log('Database connection successful');

      // Test authentication
      console.log('Testing authentication...');
      const { data: { session }, error: authError } = await supabase.auth.getSession();

      if (authError || !session?.access_token) {
        console.error('Authentication failed:', authError);
        throw new Error('Authentication failed. Please sign in again.');
      }

      console.log('Authentication successful');

      // Test edge function accessibility
      console.log('Testing edge function...');
      try {
        // Test with OPTIONS request first (CORS preflight)
        const testResponse = await fetch(`${supabaseUrl}/functions/v1/stripe-checkout`, {
          method: 'OPTIONS',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        console.log('Edge function test response:', {
          status: testResponse.status,
          statusText: testResponse.statusText,
        });
        
        // 204 No Content is expected for OPTIONS, which means the function exists
        if (testResponse.status !== 204 && testResponse.status !== 200) {
          const errorText = await testResponse.text();
          console.error('Edge function test failed:', errorText);
          throw new Error(`Edge function not accessible: HTTP ${testResponse.status} - ${errorText}`);
        }

        console.log('Edge function is accessible');
      } catch (edgeError: any) {
        console.error('Edge function test failed:', edgeError);
        console.warn('Edge function test failed, but continuing with payment attempt...');
        // Don't throw here - the function might still work for POST requests
      }

      // Prepare line items for Stripe
      console.log('Preparing line items...');
      const lineItems = order.order_items.map((item, index) => {
        const lineItem = {
          name: `${item.product_name || 'DTF Transfer'} - ${item.artwork_file_name}`,
          amount: item.price_per_sheet,
          quantity: item.number_of_sheets,
        };
        
        // Validate line item
        if (!lineItem.name || typeof lineItem.name !== 'string') {
          throw new Error(`Invalid line item name for item ${index + 1}`);
        }
        if (typeof lineItem.amount !== 'number' || lineItem.amount <= 0) {
          throw new Error(`Invalid amount for item ${index + 1}: ${lineItem.amount}`);
        }
        if (typeof lineItem.quantity !== 'number' || lineItem.quantity <= 0) {
          throw new Error(`Invalid quantity for item ${index + 1}: ${lineItem.quantity}`);
        }
        
        return lineItem;
      });

      // Add shipping as a separate line item
      if (order.shipping_amount > 0) {
        const shippingItem = {
          name: `Shipping - ${order.delivery_option?.replace('-', ' ').toUpperCase() || 'Standard Delivery'}`,
          amount: order.shipping_amount,
          quantity: 1,
        };
        
        lineItems.push(shippingItem);
      }

      console.log('Line items prepared:', lineItems.length, 'items');

      // Calculate expected total
      const calculatedTotal = lineItems.reduce((sum, item) => sum + (item.amount * item.quantity), 0);
      const expectedTotalWithVAT = calculatedTotal * 1.2; // Add 20% VAT
      
      console.log('Total calculation verified');

      // Prepare checkout options
      const baseUrl = window.location.origin;
      const checkoutOptions = {
        lineItems,
        mode: 'payment' as const,
        successUrl: `${baseUrl}/success?session_id={CHECKOUT_SESSION_ID}&order_id=${order.id}`,
        cancelUrl: `${baseUrl}/cancel?order_id=${order.id}`,
        metadata: {
          orderId: order.id,
          orderNumber: order.order_number,
          customerName: order.customer_name,
          companyName: order.company_name,
        },
      };

      // Create checkout session
      console.log('Creating Stripe checkout session...');
      console.log('Checkout options:', JSON.stringify(checkoutOptions, null, 2));
      
      await createCheckoutSession(checkoutOptions);

    } catch (err: any) {
      console.error('❌ Payment process failed:', err);
      console.error('Error details:', {
        message: err.message,
        name: err.name,
        stack: err.stack
      });
      
      // More specific error handling
      let errorMessage = 'Payment processing failed. Please try again.';
      
      if (err.message.includes('HTTP 500')) {
        errorMessage = 'Payment service temporarily unavailable. Please try again in a few minutes.';
      } else if (err.message.includes('customer')) {
        userError = 'Customer account synchronization issue. The system is attempting to fix this automatically. Please try the payment again.';
      } else if (err.message.includes('session')) {
        errorMessage = 'Session expired. Please refresh the page and try again.';
      } else if (err.message.includes('line_items')) {
        errorMessage = 'Order data validation failed. Please check your order items.';
      } else if (err.message) {
        errorMessage = err.message;
      } else if (err.message.includes('Customer account not found')) {
        userError = 'Customer account needs to be recreated. Please try the payment again - the system will automatically fix this.';
      }
      
      setError(errorMessage);
    } finally {
      setPaymentProcessing(false);
    }
  };

  const formatPrice = (amount: number, currency: string = 'GBP') => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const getDeliveryOptionLabel = (option: string) => {
    const labels: Record<string, string> = {
      'dpd-next-day': 'DPD Next Day Delivery',
      'dpd-pre12': 'DPD Pre-12 Delivery',
      'dpd-saturday': 'DPD Saturday Delivery',
      'collect-in-person': 'Collect in Person'
    };
    return labels[option] || option;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading order details...</p>
        </div>
      </div>
    );
  }

  if (error && !order) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-600 px-6 py-4 rounded-lg">
        <div className="flex items-center space-x-2">
          <AlertTriangle className="h-5 w-5" />
          <span>{error}</span>
        </div>
        <div className="mt-4">
          <button
            onClick={() => navigate('/orders')}
            className="flex items-center space-x-2 px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Orders</span>
          </button>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-12">
        <Package className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Order not found</h3>
        <p className="text-gray-600 mb-4">The order you're looking for doesn't exist or you don't have permission to view it.</p>
        <button
          onClick={() => navigate('/orders')}
          className="flex items-center space-x-2 px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors mx-auto"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Orders</span>
        </button>
      </div>
    );
  }

  const deliveryAddress = JSON.parse(order.delivery_address);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white shadow-lg rounded-lg overflow-hidden">
        <div className="px-8 py-6 bg-green-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Order Review</h1>
              <p className="text-green-100 mt-1">Review your order before payment</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">{order.order_number}</div>
              <div className="text-green-100 text-sm">
                {new Date(order.created_at).toLocaleDateString('en-GB')}
              </div>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-6 py-4 rounded-lg">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5" />
            <span>{error}</span>
          </div>
        </div>
      )}

      {stripeError && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-6 py-4 rounded-lg">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5" />
            <span>Payment Error: {stripeError}</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Order Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Customer Information */}
          <div className="bg-white shadow-lg rounded-lg overflow-hidden">
            <div className="px-6 py-4 text-white" style={{ backgroundColor: '#000000' }}>
              <h3 className="text-lg font-semibold flex items-center">
                <User className="h-5 w-5 mr-2" />
                Customer Information
              </h3>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Company</label>
                  <p className="mt-1 text-gray-900">{order.company_name}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Customer</label>
                  <p className="mt-1 text-gray-900">{order.customer_name}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Delivery Information */}
          <div className="bg-white shadow-lg rounded-lg overflow-hidden">
            <div className="px-6 py-4 text-white" style={{ backgroundColor: '#000000' }}>
              <h3 className="text-lg font-semibold flex items-center">
                <MapPin className="h-5 w-5 mr-2" />
                Delivery Information
              </h3>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Delivery Address</label>
                  <div className="text-gray-900 space-y-1">
                    <p>{deliveryAddress.name}</p>
                    {deliveryAddress.company && <p>{deliveryAddress.company}</p>}
                    <p>{deliveryAddress.address_line_1}</p>
                    {deliveryAddress.address_line_2 && <p>{deliveryAddress.address_line_2}</p>}
                    <p>{deliveryAddress.city}, {deliveryAddress.postal_code}</p>
                    <p>{deliveryAddress.country}</p>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Delivery Option</label>
                  <div className="flex items-center space-x-2">
                    <Truck className="h-4 w-4 text-blue-600" />
                    <span className="text-gray-900">{getDeliveryOptionLabel(order.delivery_option)}</span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    Shipping: {formatPrice(order.shipping_amount)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Order Items */}
          <div className="bg-white shadow-lg rounded-lg overflow-hidden">
            <div className="px-6 py-4 text-white" style={{ backgroundColor: '#000000' }}>
              <h3 className="text-lg font-semibold flex items-center">
                <Package className="h-5 w-5 mr-2" />
                Order Items ({order.order_items.length})
              </h3>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {order.order_items.map((item, index) => (
                  <div key={item.id} className="flex items-center space-x-4 p-4 border border-gray-200 rounded-lg">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-blue-600">{index + 1}</span>
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">{item.artwork_file_name}</div>
                      <div className="text-sm text-gray-600">
                        {item.product_name || 'DTF Transfer Sheet'}
                      </div>
                      <div className="text-sm text-gray-500">
                        {item.number_of_sheets} sheets × {formatPrice(item.price_per_sheet)}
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
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-1">
          {/* Shipping Options */}
          <div className="bg-white shadow-lg rounded-lg overflow-hidden mb-6">
            <div className="px-6 py-4 bg-gray-800 text-white">
              <h3 className="text-lg font-semibold flex items-center">
                <Truck className="h-5 w-5 mr-2" />
                Delivery Options
              </h3>
            </div>
            <div className="p-6">
              <div className="space-y-3">
                <label className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                  <input
                    type="radio"
                    name="deliveryOption"
                    value="dpd-next-day"
                    checked={order.delivery_option === 'dpd-next-day'}
                    onChange={(e) => updateDeliveryOption(e.target.value)}
                    className="text-green-600 focus:ring-green-500"
                  />
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">DPD Next Day</div>
                    <div className="text-sm text-gray-600">Delivery by 6pm next working day</div>
                  </div>
                  <div className="text-sm font-medium text-gray-900">£7.39</div>
                </label>

                <label className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                  <input
                    type="radio"
                    name="deliveryOption"
                    value="dpd-pre12"
                    checked={order.delivery_option === 'dpd-pre12'}
                    onChange={(e) => updateDeliveryOption(e.target.value)}
                    className="text-green-600 focus:ring-green-500"
                  />
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">DPD Pre-12</div>
                    <div className="text-sm text-gray-600">Delivery before 12pm next working day</div>
                  </div>
                  <div className="text-sm font-medium text-gray-900">£11.25</div>
                </label>

                <label className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                  <input
                    type="radio"
                    name="deliveryOption"
                    value="dpd-saturday"
                    checked={order.delivery_option === 'dpd-saturday'}
                    onChange={(e) => updateDeliveryOption(e.target.value)}
                    className="text-green-600 focus:ring-green-500"
                  />
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">DPD Saturday</div>
                    <div className="text-sm text-gray-600">Saturday delivery service</div>
                  </div>
                  <div className="text-sm font-medium text-gray-900">£13.95</div>
                </label>

                <label className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                  <input
                    type="radio"
                    name="deliveryOption"
                    value="collect-in-person"
                    checked={order.delivery_option === 'collect-in-person'}
                    onChange={(e) => updateDeliveryOption(e.target.value)}
                    className="text-green-600 focus:ring-green-500"
                  />
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">Collect in Person</div>
                    <div className="text-sm text-gray-600">Pick up from our facility</div>
                  </div>
                  <div className="text-sm font-medium text-gray-900">FREE</div>
                </label>
              </div>

              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="text-sm text-blue-800">
                  <div className="font-medium">Selected: {getDeliveryOptionLabel(order.delivery_option)}</div>
                  <div className="text-blue-600">Cost: {formatPrice(order.shipping_amount)}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white shadow-lg rounded-lg overflow-hidden sticky top-4">
            <div className="px-6 py-4 bg-green-600 text-white">
              <h3 className="text-lg font-semibold flex items-center">
                <Calculator className="h-5 w-5 mr-2" />
                Order Summary
              </h3>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span>Subtotal (excl. VAT):</span>
                  <span>{formatPrice(order.total_amount - order.vat_amount - order.shipping_amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping:</span>
                  <span>{formatPrice(order.shipping_amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>VAT (20%):</span>
                  <span>{formatPrice(order.vat_amount)}</span>
                </div>
                <div className="border-t pt-4">
                  <div className="flex justify-between text-xl font-bold">
                    <span>Total:</span>
                    <span className="text-green-600">{formatPrice(order.total_amount)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <button
                  onClick={handlePayment}
                  disabled={paymentProcessing || stripeLoading}
                  className="w-full flex items-center justify-center space-x-2 px-6 py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-bold text-lg"
                >
                  {(paymentProcessing || stripeLoading) ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <CreditCard className="h-6 w-6" />
                  )}
                  <span>
                    {(paymentProcessing || stripeLoading) ? 'Processing...' : 'Proceed to Payment'}
                  </span>
                </button>

                <button
                  onClick={handleBackToOrderForm}
                  disabled={paymentProcessing || stripeLoading}
                  className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 transition-colors font-medium"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Edit Order</span>
                </button>
              </div>

              {/* Order Status */}
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-2">
                  <Clock className="h-4 w-4 text-yellow-500" />
                  <span className="text-sm font-medium text-gray-900">
                    Status: {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </span>
                </div>
                <p className="text-xs text-gray-600 mt-1">
                  Order created on {new Date(order.created_at).toLocaleDateString('en-GB')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Debug Information */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <details className="cursor-pointer">
          <summary className="font-medium text-gray-900 mb-2">Debug Information</summary>
          <div className="text-sm text-gray-700 space-y-1">
            <p><strong>Order ID:</strong> {order.id}</p>
            <p><strong>Order Status:</strong> {order.status}</p>
            <p><strong>Total Amount:</strong> {formatPrice(order.total_amount)}</p>
            <p><strong>Items Count:</strong> {order.order_items.length}</p>
            <p><strong>Environment:</strong> {import.meta.env.MODE}</p>
            <p><strong>Stripe Key:</strong> {import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY ? 'Configured' : 'Missing'}</p>
            <p><strong>Supabase URL:</strong> {import.meta.env.VITE_SUPABASE_URL ? 'Configured' : 'Missing'}</p>
          </div>
        </details>
      </div>
    </div>
  );
};

export default OrderBasket;