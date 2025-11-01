import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { generateInvoicePDF } from '../Admin/InvoiceGenerator';
import Footer from '../Footer';
import { 
  Package, Download, Eye, Clock, CheckCircle, XCircle, RefreshCw, 
  FileText, Calendar, Plus, Filter, Search, ArrowUpDown, Trash2, AlertTriangle, Wifi
} from 'lucide-react';

interface OrderItem {
  id: string;
  artwork_file_name: string;
  artwork_file_url: string;
  number_of_sheets: number;
  price_per_sheet: number;
  total_price: number;
  printer_assigned: string | null;
  choke: number | null;
  eclosion_mode: string | null;
  eclosion_type: string | null;
}

interface Order {
  id: string;
  order_number: string;
  company_name: string;
  customer_name: string;
  total_amount: number;
  vat_amount: number;
  shipping_amount: number;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  created_at: string;
  delivery_address: string;
  order_items: OrderItem[];
}

const OrderList: React.FC = () => {
  const { profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'amount' | 'status'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [retryCount, setRetryCount] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);
  const [networkError, setNetworkError] = useState(false);
  const [downloadedInvoices, setDownloadedInvoices] = useState<Set<string>>(new Set());

  const generateCustomerInvoice = async (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    // Transform order data to match the invoice generator format
    const invoiceData = {
      ...order,
      profiles: {
        email: profile?.email || '',
        phone: profile?.phone || ''
      }
    };

    try {
      await generateInvoicePDF(invoiceData);
      // Mark invoice as downloaded
      setDownloadedInvoices(prev => new Set([...prev, orderId]));
    } catch (error) {
      console.error('Failed to generate invoice:', error);
    }
  };

  useEffect(() => {
    if (profile?.id) {
      fetchOrders();
    }
  }, [profile?.id]);

  const fetchOrders = async (isRetry = false) => {
    if (isRetry) {
      setIsRetrying(true);
      setRetryCount(prev => prev + 1);
    } else {
      setLoading(true);
    }

    try {
      if (!profile?.id) {
        console.log('No profile ID available, skipping order fetch');
        setLoading(false);
        return;
      }

      console.log('Fetching orders for user:', profile.id);
      setNetworkError(false);
      setError('');

      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (*)
        `)
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      console.log('Fetched orders:', data?.length || 0);
      setOrders(data || []);
      setRetryCount(0); // Reset retry count on success
    } catch (err: any) {
      console.error('Error fetching orders:', err);
      
      // Check if this is a network/CORS error
      if (err.name === 'TypeError' && err.message === 'Failed to fetch') {
        setNetworkError(true);
        setError('Unable to connect to the server. This might be a network issue or CORS configuration problem.');
      } else {
        setError(err.message || 'Failed to fetch orders');
      }
    } finally {
      setLoading(false);
      setIsRetrying(false);
    }
  };

  const handleRetry = () => {
    setLoading(true);
    fetchOrders(true);
  };

  const renderNetworkErrorMessage = () => (
    <div className="bg-orange-50 border border-orange-200 text-orange-800 px-6 py-4 rounded-lg">
      <div className="flex items-center space-x-2 mb-3">
        <Wifi className="h-5 w-5" />
        <span className="font-medium">Connection Issue</span>
      </div>
      <p className="mb-3">Unable to connect to the server. This could be due to:</p>
      <ul className="list-disc list-inside text-sm space-y-1 mb-4">
        <li>Network connectivity issues</li>
        <li>CORS configuration in Supabase (add http://localhost:5173 to allowed origins)</li>
        <li>Temporary server unavailability</li>
      </ul>
      <p className="text-sm mb-3">Retry attempts: {retryCount}/3</p>
    </div>
  );

  const handleReorder = async (order: Order) => {
    setReorderingId(order.id);
    try {
      const reorderData = {
        orderItems: order.order_items.map((item, index) => ({
          id: (index + 1).toString(),
          artworkName: item.artwork_file_name,
          artworkUrl: item.artwork_file_url,
          numberOfSheets: item.number_of_sheets,
          artworkFile: null,
          printerAssigned: item.printer_assigned,
          choke: item.choke,
          eclosionMode: item.eclosion_mode,
          eclosionType: item.eclosion_type
        })),
        deliveryAddress: order.delivery_address ? JSON.parse(order.delivery_address) : null,
        originalOrderNumber: order.order_number
      };

      sessionStorage.setItem('reorderData', JSON.stringify(reorderData));
      navigate('/orders/new?reorder=true');
    } catch (err: any) {
      setError('Failed to prepare reorder: ' + err.message);
    } finally {
      setReorderingId(null);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!window.confirm('Are you sure you want to delete this order? This action cannot be undone.')) {
      return;
    }

    if (!profile?.id) {
      setError('User profile not loaded. Please refresh the page and try again.');
      return;
    }

    setDeletingId(orderId);
    setError(''); // Clear any previous errors
    
    try {
      console.log('🗑️ Deleting order:', orderId);
      console.log('User ID:', profile.id);
      
      // First, verify the order exists and belongs to the user
      const { data: orderCheck, error: checkError } = await supabase
        .from('orders')
        .select('id, order_number, status')
        .eq('id', orderId)
        .eq('user_id', profile.id)
        .single();

      if (checkError) {
        console.error('❌ Error checking order:', checkError);
        throw new Error(`Order verification failed: ${checkError.message}`);
      }

      if (!orderCheck) {
        throw new Error('Order not found or you do not have permission to delete it.');
      }

      console.log('✅ Order verified:', orderCheck);

      // Step 1: Delete all order items first (explicit deletion for safety)
      console.log('🗑️ Deleting order items...');
      const { error: itemsError } = await supabase
        .from('order_items')
        .delete()
        .eq('order_id', orderId);

      if (itemsError) {
        console.error('❌ Failed to delete order items:', itemsError);
        throw new Error(`Failed to delete order items: ${itemsError.message}`);
      }

      console.log('✅ Order items deleted successfully');

      // Step 2: Delete the main order
      console.log('🗑️ Deleting main order...');
      const { data: deletedRows, error } = await supabase
        .from('orders')
        .delete()
        .eq('id', orderId)
        .eq('user_id', profile.id)
        .select();

      if (error) {
        console.error('❌ Failed to delete order:', error);
        throw new Error(`Delete failed: ${error.message}`);
      }

      // Check if any rows were actually deleted
      if (!deletedRows || deletedRows.length === 0) {
        console.error('❌ No rows were deleted - order may not exist or permission denied');
        throw new Error('Order deletion failed - no rows were affected');
      }

      console.log('✅ Order deleted successfully');
      
      // Step 3: Log successful deletion
      console.log(`✅ Deletion verified - ${deletedRows.length} order(s) removed from database`);

      // Step 4: Update local state
      setOrders(prevOrders => prevOrders.filter(order => order.id !== orderId));
      
      // Show success message
      const successMessage = `Order ${orderCheck.order_number} deleted successfully`;
      console.log(successMessage);
      
      // Optional: Show success notification to user
      setError(''); // Clear any errors
      
    } catch (err: any) {
      console.error('❌ Delete order error:', err);
      setError(`Failed to delete order: ${err.message}`);
      // Refresh orders to ensure state consistency
      await fetchOrders();
    } finally {
      setDeletingId(null);
    }
  };

  // Prevent page refresh/navigation during delete operations
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (deletingId) {
        e.preventDefault();
        e.returnValue = 'Delete operation in progress. Are you sure you want to leave?';
        return e.returnValue;
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [deletingId]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'processing':
        return <Package className="h-4 w-4 text-blue-500" />;
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'cancelled':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'processing':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatPrice = (amount: number, currency: string = 'GBP') => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const filteredAndSortedOrders = orders
    .filter(order => {
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
      const matchesSearch = searchTerm === '' || 
        order.order_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.company_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.order_items.some(item => 
          item.artwork_file_name.toLowerCase().includes(searchTerm.toLowerCase())
        );
      return matchesStatus && matchesSearch;
    })
    .sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'date':
          comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          break;
        case 'amount':
          comparison = a.total_amount - b.total_amount;
          break;
        case 'status':
          comparison = a.status.localeCompare(b.status);
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const toggleSort = (field: 'date' | 'amount' | 'status') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  // Show loading state if either auth is loading or orders are loading
  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">{authLoading ? 'Loading user profile...' : 'Loading your orders...'}</p>
          </div>
        </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        {networkError ? renderNetworkErrorMessage() : (
          <div className="bg-red-50 border border-red-200 text-red-600 px-6 py-4 rounded-lg">
            <div className="flex items-center space-x-2">
              <XCircle className="h-5 w-5" />
              <span className="font-medium">Error loading orders</span>
            </div>
            <p className="mt-2">{error}</p>
          </div>
        )}
        <div className="flex space-x-3">
          <button
            onClick={handleRetry}
            disabled={isRetrying || retryCount >= 3}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isRetrying ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span>{isRetrying ? 'Retrying...' : 'Retry Connection'}</span>
          </button>
          {networkError && (
            <button
              onClick={() => window.open('https://supabase.com/docs/guides/api/cors', '_blank')}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
            >
              <AlertTriangle className="h-4 w-4" />
              <span>CORS Setup Guide</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
    <div className="space-y-8">
        {/* Header Section */}
        <div className="bg-white shadow-lg rounded-lg overflow-hidden">
          <div className="px-8 py-3 text-white" style={{ background: 'linear-gradient(to right, #000000, #000000)' }}>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold">Your Order History</h1>
                <p className="text-gray-100 mt-1">Your complete order history</p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold">{filteredAndSortedOrders.length}</div>
                <div className="text-blue-100 text-sm">
                  {filteredAndSortedOrders.length === 1 ? 'Order' : 'Orders'} Found
                </div>
              </div>
            </div>
          </div>

          {/* Filters and Search */}
          <div className="px-8 py-6 bg-gray-50 border-b">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0 md:space-x-4">
              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search orders, artwork names..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-gray-500 w-full sm:w-64"
                  />
                </div>

                {/* Status Filter */}
                <div className="relative">
                  <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="pl-10 pr-8 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-gray-500 appearance-none bg-white"
                  >
                    <option value="all">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <button
                onClick={() => navigate('/')}
                className="flex items-center space-x-2 px-6 py-2 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors font-medium"
              >
                <Plus className="h-4 w-4" />
                <span>New Order</span>
              </button>
            </div>
          </div>
        </div>

        {/* Orders Content */}
        {filteredAndSortedOrders.length === 0 ? (
          <div className="bg-white shadow-lg rounded-lg p-12">
            <div className="text-center">
              <div className="mx-auto w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-6">
                <Package className="h-10 w-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                {orders.length === 0 ? 'No Orders Yet' : 'No Orders Match Your Search'}
              </h3>
              <p className="text-gray-600 mb-6">
                {orders.length === 0 
                  ? 'Start by creating your first DTF transfer order'
                  : 'Try adjusting your search criteria or filters'
                }
              </p>
              <div className="flex justify-center space-x-4">
                <button
                  onClick={() => navigate('/')}
                  className="flex items-center space-x-2 px-6 py-3 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors font-medium"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Your First Order</span>
                </button>
                {orders.length > 0 && (
                  <button
                    onClick={() => {
                      setSearchTerm('');
                      setStatusFilter('all');
                    }}
                    className="flex items-center space-x-2 px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>Clear Filters</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white shadow-lg rounded-lg overflow-hidden">
            {/* Table Header */}
            <div className="bg-gray-50 px-6 py-4 border-b">
              <div className="grid grid-cols-12 gap-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                <div className="col-span-3">
                  <button
                    onClick={() => toggleSort('date')}
                    className="flex items-center space-x-1 hover:text-gray-700 transition-colors"
                  >
                    <span>Order Details</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </div>
                <div className="col-span-3">Items</div>
                <div className="col-span-2">
                  <button
                    onClick={() => toggleSort('status')}
                    className="flex items-center space-x-1 hover:text-gray-700 transition-colors"
                  >
                    <span>Status</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </div>
                <div className="col-span-2">
                  <button
                    onClick={() => toggleSort('amount')}
                    className="flex items-center space-x-1 hover:text-gray-700 transition-colors"
                  >
                    <span>Total</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </div>
                <div className="col-span-2">Actions</div>
              </div>
            </div>

            {/* Table Body */}
            <div className="divide-y divide-gray-200">
              {filteredAndSortedOrders.map((order, index) => (
                <div 
                  key={order.id} 
                  className={`grid grid-cols-12 gap-4 px-6 py-6 hover:bg-blue-50 transition-colors ${
                    index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                  }`}
                >
                  {/* Order Details */}
                  <div className="col-span-3">
                    <div className="flex items-start space-x-3">
                      {getStatusIcon(order.status)}
                      <div>
                        <div className="font-semibold text-gray-900 text-sm">{order.order_number}</div>
                        <div className="text-xs text-gray-600 mt-1">{order.company_name}</div>
                        <div className="flex items-center space-x-1 text-xs text-gray-500 mt-1">
                          <Calendar className="h-3 w-3" />
                          <span>{new Date(order.created_at).toLocaleDateString('en-GB')}</span>
                        </div>
                        <div className="text-xs text-gray-500">
                          {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Items */}
                  <div className="col-span-3">
                    <div className="space-y-1">
                      {order.order_items.slice(0, 2).map((item, idx) => (
                        <div key={idx} className="flex items-center space-x-2 text-xs">
                          <FileText className="h-3 w-3 text-blue-600 flex-shrink-0" />
                          <div className="flex flex-col min-w-0 flex-1">
                            <span className="text-gray-900 font-medium truncate">
                              {item.artwork_file_name.length > 10 
                                ? `${item.artwork_file_name.substring(0, 10)}...` 
                                : item.artwork_file_name}
                            </span>
                          </div>
                          <span className="text-gray-500">({item.number_of_sheets})</span>
                        </div>
                      ))}
                      {order.order_items.length > 2 && (
                        <div className="text-xs text-gray-500 font-medium">
                          +{order.order_items.length - 2} more items
                        </div>
                      )}
                      <div className="text-xs text-gray-500 mt-1">
                        {order.order_items.reduce((sum, item) => sum + item.number_of_sheets, 0)} sheets total
                      </div>
                    </div>
                  </div>

                  {/* Status */}
                  <div className="col-span-2">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(order.status)}`}>
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </span>
                  </div>

                  {/* Total */}
                  <div className="col-span-2">
                    <div className="text-lg font-bold text-gray-900">{formatPrice(order.total_amount)}</div>
                    <div className="text-xs text-gray-500">inc. VAT & shipping</div>
                  </div>

                  {/* Actions */}
                  <div className="col-span-2">
                    <div className="flex flex-col space-y-2">
                      {/* Prominent Download Invoice Button */}
                      <button
                        onClick={() => generateCustomerInvoice(order.id)}
                        disabled={downloadedInvoices.has(order.id)}
                        className={`relative flex items-center justify-center space-x-2 px-4 py-2.5 text-sm font-bold text-white rounded-lg transition-all duration-300 overflow-hidden ${
                          downloadedInvoices.has(order.id)
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 shadow-lg hover:shadow-xl transform hover:scale-105'
                        }`}
                        title={downloadedInvoices.has(order.id) ? 'Invoice Downloaded' : 'Download Invoice'}
                      >
                        {!downloadedInvoices.has(order.id) && (
                          <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-20 animate-shimmer"></span>
                        )}
                        <Download className="h-4 w-4" />
                        <span>{downloadedInvoices.has(order.id) ? 'Downloaded' : 'Invoice'}</span>
                      </button>

                      <button
                        onClick={() => handleReorder(order)}
                        disabled={reorderingId === order.id}
                        className="flex items-center justify-center space-x-1 px-3 py-1.5 text-xs font-medium text-white bg-black border border-transparent rounded-md hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {reorderingId === order.id ? (
                          <RefreshCw className="h-3 w-3 animate-spin" />
                        ) : (
                          <RefreshCw className="h-3 w-3" />
                        )}
                        <span>Reorder</span>
                      </button>

                      <div className="flex space-x-1">
                        <button className="flex items-center justify-center px-2 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors flex-1">
                          <Eye className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => handleDeleteOrder(order.id)}
                          disabled={deletingId === order.id}
                          className="flex items-center justify-center px-2 py-1 text-xs font-medium text-white bg-red-600 border border-transparent rounded hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-1"
                          title="Delete Order"
                        >
                          {deletingId === order.id ? (
                            <RefreshCw className="h-3 w-3 animate-spin" />
                          ) : (
                            <Trash2 className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    <Footer />
    </>
  );
};

export default OrderList;