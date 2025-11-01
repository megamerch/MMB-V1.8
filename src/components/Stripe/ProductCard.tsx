import React from 'react';
import { Product } from '../../stripe-config';
import { useNavigate } from 'react-router-dom';
import { ShoppingCart, Loader2, Package } from 'lucide-react';

interface ProductCardProps {
  product: Product;
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const navigate = useNavigate();

  const handleOrderNow = () => {
    navigate('/orders/new');
  };

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: currency,
    }).format(price);
  };

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow">
      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">{product.name}</h3>
            <p className="text-gray-600 text-sm">{product.description}</p>
          </div>
          <div className="ml-4 text-right">
            <Package className="h-8 w-8 text-blue-600 mx-auto mb-1" />
          </div>
        </div>
        
        {product.price && product.currency && (
          <div className="mb-6">
            <div className="text-center p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
              <span className="text-3xl font-bold text-blue-600">
                {formatPrice(product.price, product.currency)}
              </span>
              <div className="text-sm text-blue-700 mt-1">
                per sheet
              </div>
            </div>
          </div>
        )}

        {/* Product Details */}
        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <div className="text-xs text-gray-600 space-y-1">
            <div className="flex justify-between">
              <span>Width:</span>
              <span className="font-medium">560mm</span>
            </div>
            <div className="flex justify-between">
              <span>Length:</span>
              <span className="font-medium">
                {product.name.includes('{0.10m}') ? '100mm' :
                 product.name.includes('{0.25m}') ? '250mm' :
                 product.name.includes('{0.20m}') ? '200mm' :
                 product.name.includes('{0.35m}') ? '350mm' :
                 product.name.includes('{0.5m}') ? '500mm' :
                 product.name.includes('{1m}') ? '1000mm' :
                 product.name.includes('{2m}') ? '2000mm' :
                 product.name.includes('{3m}') ? '3000mm' : '100mm'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Area:</span>
              <span className="font-medium">
                {product.name.includes('{0.10m}') ? '0.056m²' :
                 product.name.includes('{0.25m}') ? '0.14m²' :
                 product.name.includes('{0.20m}') ? '0.112m²' :
                 product.name.includes('{0.35m}') ? '0.196m²' :
                 product.name.includes('{0.5m}') ? '0.28m²' :
                 product.name.includes('{1m}') ? '0.56m²' :
                 product.name.includes('{2m}') ? '1.12m²' :
                 product.name.includes('{3m}') ? '1.68m²' : '0.056m²'}
              </span>
            </div>
          </div>
        </div>

        {/* Value Indicator */}
        {product.price && (
          <div className="mb-4 text-center">
            <div className="text-xs text-gray-500">
              Cost per m²: {formatPrice(
                product.name.includes('{0.10m}') ? product.price / 0.056 :
                product.name.includes('{0.25m}') ? product.price / 0.14 :
                product.name.includes('{0.20m}') ? product.price / 0.112 :
                product.name.includes('{0.35m}') ? product.price / 0.196 :
                product.name.includes('{0.5m}') ? product.price / 0.28 :
                product.name.includes('{1m}') ? product.price / 0.56 :
                product.name.includes('{2m}') ? product.price / 1.12 :
                product.name.includes('{3m}') ? product.price / 1.68 :
                product.price / 0.056,
                product.currency
              )}
            </div>
            {product.name.includes('{1m}') && (
              <div className="text-xs text-green-600 font-medium mt-1">
                Most Popular!
              </div>
            )}
          </div>
        )}

        <button
          onClick={handleOrderNow}
          className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors font-medium text-lg"
        >
          <ShoppingCart className="h-4 w-4" />
          <span>
            Order Now
          </span>
        </button>
      </div>
    </div>
  );
};

export default ProductCard;