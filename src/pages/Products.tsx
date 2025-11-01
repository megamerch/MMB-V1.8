import React from 'react';
import ProductCard from '../components/Stripe/ProductCard';
import { products } from '../stripe-config';
import { Package } from 'lucide-react';
import Footer from '../components/Footer';

const Products: React.FC = () => {
  return (
    <>
      <div className="space-y-6">
      <div className="text-center">
        <div className="flex items-center justify-center mb-4">
          <Package className="h-8 w-8 text-gray-600 mr-2" />
          <h1 className="text-3xl font-bold text-gray-900">DTF Transfer Products</h1>
        </div>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Professional DTF transfer sheets in multiple sizes. High-quality prints with vibrant colors
          and excellent durability for all your transfer needs.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      {products.length === 0 && (
        <div className="text-center py-12">
          <Package className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No products available</h3>
          <p className="text-gray-600">Check back soon for new products!</p>
        </div>
      )}

      {/* Product Information */}
      <div className="bg-gray-50 rounded-lg p-6 mt-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Product Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-gray-800">
          <div>
            <h4 className="font-medium mb-2">Sheet Specifications:</h4>
            <ul className="space-y-1">
              <li>• Width: 560mm (consistent across all sizes)</li>
              <li>• Lengths: 100mm, 250mm, 350mm, 500mm, 1000mm, 2000mm, 3000mm</li>
              <li>• High-quality DTF transfer material</li>
              <li>• Professional grade adhesion</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium mb-2">Features:</h4>
            <ul className="space-y-1">
              <li>• Vibrant, long-lasting colors</li>
              <li>• Excellent wash durability</li>
              <li>• Soft hand feel</li>
              <li>• Compatible with various fabrics</li>
              <li>• Subscription options available</li>
            </ul>
          </div>
        </div>
        
        <div className="mt-6 p-4 bg-white rounded-lg border border-gray-200">
          <h4 className="font-medium text-gray-900 mb-2">Pricing Options:</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-800">
            <div>
              <h5 className="font-medium mb-1">One-time Purchase:</h5>
              <ul className="space-y-1 text-xs">
                <li>• 0.10m, 0.25m, 0.35m, 0.5m, 1m, 2m, 3m sheets</li>
                <li>• Pay once, use immediately</li>
                <li>• Perfect for single projects</li>
              </ul>
            </div>
            <div>
              <h5 className="font-medium mb-1">All Sizes Available:</h5>
              <ul className="space-y-1 text-xs">
                <li>• From compact 0.10m to large 3m sheets</li>
                <li>• Immediate availability after purchase</li>
                <li>• Suitable for all project sizes</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
      </div>
      <Footer />
    </>
  );
};

export default Products;