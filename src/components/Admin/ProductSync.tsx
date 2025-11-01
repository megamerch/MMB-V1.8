import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { RefreshCw, Package, CheckCircle, AlertCircle, Download, Eye, EyeOff } from 'lucide-react';

interface StripeProduct {
  id: string;
  priceId: string;
  name: string;
  description: string;
  mode: 'payment';
  price: number;
  currency: string;
  active: boolean;
  created: number;
  metadata: Record<string, string>;
}

interface SyncResult {
  success: boolean;
  products?: StripeProduct[];
  count?: number;
  synced_at?: string;
  error?: string;
  details?: string;
}

const ProductSync: React.FC = () => {
  const [syncing, setSyncing] = useState(false);
  const [result, setResult] = useState<SyncResult | null>(null);
  const [error, setError] = useState('');
  const [showRawData, setShowRawData] = useState(false);

  const syncProducts = async () => {
    setSyncing(true);
    setError('');
    setResult(null);

    try {
      console.log('🔄 Starting product sync...');
      
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      if (!supabaseUrl) {
        throw new Error('Supabase URL not configured');
      }

      // Get authentication token
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('Not authenticated. Please sign in again.');
      }

      const response = await fetch(`${supabaseUrl}/functions/v1/sync-stripe-products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data: SyncResult = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Sync failed');
      }

      console.log('✅ Products synced successfully:', data);
      setResult(data);

      // Generate updated stripe-config.ts content
      if (data.products) {
        generateConfigFile(data.products);
      }

    } catch (err: any) {
      console.error('❌ Sync failed:', err);
      setError(err.message || 'Failed to sync products');
    } finally {
      setSyncing(false);
    }
  };

  const generateConfigFile = (products: StripeProduct[]) => {
    const configContent = `export interface Product {
  id: string;
  priceId: string;
  name: string;
  description: string;
  mode: 'payment' | 'subscription';
  price?: number;
  currency?: string;
}

export const products: Product[] = [
${products.map(product => `  {
    id: '${product.id}',
    priceId: '${product.priceId}',
    name: '${product.name}',
    description: '${product.description}',
    mode: '${product.mode}',
    price: ${product.price},
    currency: '${product.currency}'
  }`).join(',\n')}
];

export const getProductById = (id: string): Product | undefined => {
  return products.find(product => product.id === id);
};

export const getProductByPriceId = (priceId: string): Product | undefined => {
  return products.find(product => product.priceId === priceId);
};
`;

    // Create downloadable file
    const blob = new Blob([configContent], { type: 'text/typescript' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'stripe-config.ts';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const formatPrice = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  return (
    <div className="bg-white shadow-lg rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center">
            <Package className="h-6 w-6 mr-2" />
            Stripe Products Sync
          </h2>
          <p className="text-gray-600 text-sm mt-1">
            Sync products from your Stripe account to update the local configuration
          </p>
        </div>
        <button
          onClick={syncProducts}
          disabled={syncing}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {syncing ? (
            <RefreshCw className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          <span>{syncing ? 'Syncing...' : 'Sync Products'}</span>
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center space-x-2 text-red-600 mb-2">
            <AlertCircle className="h-5 w-5" />
            <span className="font-medium">Sync Failed</span>
          </div>
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {result && result.success && (
        <div className="space-y-6">
          {/* Success Summary */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 text-green-600 mb-2">
              <CheckCircle className="h-5 w-5" />
              <span className="font-medium">Sync Successful</span>
            </div>
            <div className="text-green-700 space-y-1">
              <p>Found {result.count} active products in Stripe</p>
              <p>Synced at: {result.synced_at ? new Date(result.synced_at).toLocaleString() : 'Unknown'}</p>
              <p className="text-sm">Updated stripe-config.ts file has been downloaded</p>
            </div>
          </div>

          {/* Products List */}
          {result.products && result.products.length > 0 && (
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900">Synced Products ({result.products.length})</h3>
                <button
                  onClick={() => setShowRawData(!showRawData)}
                  className="flex items-center space-x-2 text-sm text-gray-600 hover:text-gray-800"
                >
                  {showRawData ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  <span>{showRawData ? 'Hide' : 'Show'} Raw Data</span>
                </button>
              </div>
              
              <div className="space-y-3">
                {result.products.map((product, index) => (
                  <div key={product.id} className="bg-white border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{product.name}</h4>
                        <p className="text-sm text-gray-600">{product.description}</p>
                        <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                          <span>ID: {product.id}</span>
                          <span>Price ID: {product.priceId}</span>
                          <span>Created: {new Date(product.created * 1000).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-gray-900">
                          {formatPrice(product.price, product.currency)}
                        </div>
                        <div className="text-sm text-gray-600">{product.currency}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {showRawData && (
                <div className="mt-4 p-4 bg-gray-100 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Raw Sync Data</h4>
                  <pre className="text-xs text-gray-700 overflow-x-auto whitespace-pre-wrap">
                    {JSON.stringify(result, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* Instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-medium text-blue-900 mb-2">Next Steps</h4>
            <div className="text-blue-800 text-sm space-y-1">
              <p>1. The updated stripe-config.ts file has been downloaded to your computer</p>
              <p>2. Replace the current src/stripe-config.ts file with the downloaded version</p>
              <p>3. Restart the development server to apply the changes</p>
              <p>4. Your new products (including the 80mm product) will now be available in the order form</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductSync;