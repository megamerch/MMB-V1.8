import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { User, Package, Calendar, TrendingUp, ShoppingCart, Eye, ChevronRight } from 'lucide-react';

interface Customer {
  id: string;
  email: string;
  customer_name: string;
  company_name: string;
  phone: string;
  created_at: string;
  order_count: number;
  total_spent: number;
  last_order_date: string;
}

interface CustomerOrder {
  id: string;
  order_number: string;
  company_name: string;
  customer_name: string;
  total_amount: number;
  status: string;
  created_at: string;
  order_items: Array<{
    id: string;
    artwork_file_name: string;
    number_of_sheets: number;
    total_price: number;
  }>;
}

export function CustomerOrderHistory() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [customerOrders, setCustomerOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadCustomers();
  }, []);

  useEffect(() => {
    if (selectedCustomerId) {
      loadCustomerOrders(selectedCustomerId);
    }
  }, [selectedCustomerId]);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, email, customer_name, company_name, phone, created_at')
        .order('created_at', { ascending: false });

      if (profilesError) throw profilesError;

      const customersWithStats = await Promise.all(
        (profiles || []).map(async (profile) => {
          const { data: orders, error: ordersError } = await supabase
            .from('orders')
            .select('id, total_amount, created_at')
            .eq('user_id', profile.id)
            .order('created_at', { ascending: false });

          if (ordersError) {
            console.error('Error loading orders for customer:', ordersError);
            return {
              ...profile,
              order_count: 0,
              total_spent: 0,
              last_order_date: '',
            };
          }

          const orderCount = orders?.length || 0;
          const totalSpent = orders?.reduce((sum, order) => sum + parseFloat(order.total_amount.toString()), 0) || 0;
          const lastOrderDate = orders?.[0]?.created_at || '';

          return {
            ...profile,
            order_count: orderCount,
            total_spent: totalSpent,
            last_order_date: lastOrderDate,
          };
        })
      );

      setCustomers(customersWithStats.filter(c => c.order_count > 0));
    } catch (err: any) {
      console.error('Error loading customers:', err);
      setError(err.message || 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  const loadCustomerOrders = async (customerId: string) => {
    try {
      setLoadingOrders(true);
      setError(null);

      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (*)
        `)
        .eq('user_id', customerId)
        .order('created_at', { ascending: false });

      if (ordersError) throw ordersError;

      setCustomerOrders(orders || []);
    } catch (err: any) {
      console.error('Error loading customer orders:', err);
      setError(err.message || 'Failed to load customer orders');
    } finally {
      setLoadingOrders(false);
    }
  };

  const handleReorderForCustomer = async (orderId: string, customerId: string) => {
    try {
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (*)
        `)
        .eq('id', orderId)
        .single();

      if (orderError) throw orderError;

      const reorderData = {
        orderItems: order.order_items.map((item: any) => ({
          id: crypto.randomUUID(),
          artworkName: item.artwork_file_name,
          artworkUrl: item.artwork_file_url,
          fileType: item.artwork_file_name.split('.').pop() || '',
          fileSize: 0,
          numberOfSheets: item.number_of_sheets,
          pricePerSheet: item.price_per_sheet,
          totalPrice: item.total_price,
          productId: item.product_id || '',
          productName: item.product_name || 'DTF Transfer Sheet',
          productDescription: item.product_description || '',
        })),
        deliveryAddress: JSON.parse(order.delivery_address),
        billingAddress: JSON.parse(order.billing_address),
        deliveryOption: order.delivery_option,
        companyName: order.company_name,
        customerName: order.customer_name,
        notes: '',
      };

      localStorage.setItem(`orderForm_draft_${customerId}`, JSON.stringify(reorderData));

      window.open(`/?reorder=true&customerId=${customerId}`, '_blank');
    } catch (err: any) {
      console.error('Error preparing reorder:', err);
      setError(err.message || 'Failed to prepare reorder');
    }
  };

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
    }).format(amount);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredCustomers = customers.filter(customer =>
    customer.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedCustomer = customers.find(c => c.id === selectedCustomerId);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-blue-100 rounded-lg">
          <User className="w-6 h-6 text-blue-600" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Customer Order History</h2>
          <p className="text-sm text-gray-600">View customer orders and create reorders</p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div>
            <input
              type="text"
              placeholder="Search customers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="p-4 bg-gray-50 border-b">
              <h3 className="font-semibold text-gray-900">
                Customers ({filteredCustomers.length})
              </h3>
            </div>
            <div className="divide-y divide-gray-200 max-h-[600px] overflow-y-auto">
              {filteredCustomers.map((customer) => (
                <div
                  key={customer.id}
                  onClick={() => setSelectedCustomerId(customer.id)}
                  className={`p-4 cursor-pointer transition-colors hover:bg-gray-50 ${
                    selectedCustomerId === customer.id ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">
                        {customer.customer_name || customer.email}
                      </p>
                      {customer.company_name && (
                        <p className="text-sm text-gray-600 truncate">{customer.company_name}</p>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Package className="w-3 h-3" />
                          {customer.order_count} orders
                        </span>
                        <span className="flex items-center gap-1">
                          <TrendingUp className="w-3 h-3" />
                          {formatPrice(customer.total_spent)}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                  </div>
                </div>
              ))}

              {filteredCustomers.length === 0 && (
                <div className="p-8 text-center text-gray-500">
                  <User className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                  <p>No customers found</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          {selectedCustomer ? (
            <div className="space-y-4">
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {selectedCustomer.customer_name}
                    </h3>
                    {selectedCustomer.company_name && (
                      <p className="text-gray-600">{selectedCustomer.company_name}</p>
                    )}
                    <p className="text-sm text-gray-500 mt-1">{selectedCustomer.email}</p>
                    {selectedCustomer.phone && (
                      <p className="text-sm text-gray-500">{selectedCustomer.phone}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-blue-600">
                      {formatPrice(selectedCustomer.total_spent)}
                    </div>
                    <p className="text-sm text-gray-500">Total Spent</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                  <div>
                    <p className="text-sm text-gray-500">Total Orders</p>
                    <p className="text-xl font-semibold text-gray-900">
                      {selectedCustomer.order_count}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Last Order</p>
                    <p className="text-xl font-semibold text-gray-900">
                      {selectedCustomer.last_order_date
                        ? formatDate(selectedCustomer.last_order_date)
                        : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>

              {loadingOrders ? (
                <div className="flex items-center justify-center p-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : (
                <div className="space-y-4">
                  <h4 className="font-semibold text-gray-900">Order History</h4>
                  {customerOrders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <div className="flex items-center gap-3">
                            <h5 className="font-semibold text-gray-900">{order.order_number}</h5>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                                order.status
                              )}`}
                            >
                              {order.status}
                            </span>
                          </div>
                          <p className="text-sm text-gray-500 mt-1">
                            <Calendar className="w-3 h-3 inline mr-1" />
                            {formatDate(order.created_at)}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold text-gray-900">
                            {formatPrice(order.total_amount)}
                          </div>
                          <p className="text-xs text-gray-500">
                            {order.order_items?.length || 0} items
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2 mb-3">
                        {order.order_items?.slice(0, 3).map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between text-sm py-1"
                          >
                            <span className="text-gray-600 truncate flex-1">
                              {item.artwork_file_name}
                            </span>
                            <span className="text-gray-500 ml-2">
                              {item.number_of_sheets} sheets
                            </span>
                          </div>
                        ))}
                        {order.order_items && order.order_items.length > 3 && (
                          <p className="text-xs text-gray-500">
                            +{order.order_items.length - 3} more items
                          </p>
                        )}
                      </div>

                      <div className="flex gap-2 pt-3 border-t">
                        <button
                          onClick={() => handleReorderForCustomer(order.id, selectedCustomer.id)}
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                        >
                          <ShoppingCart className="w-4 h-4" />
                          Create Reorder
                        </button>
                      </div>
                    </div>
                  ))}

                  {customerOrders.length === 0 && (
                    <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
                      <Package className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                      <p className="text-gray-500">No orders found for this customer</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <User className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Select a Customer
              </h3>
              <p className="text-gray-600">
                Choose a customer from the list to view their order history
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
