import React from 'react';
import StripeConnectionTest from '../components/Debug/StripeConnectionTest';
import SupabaseConnectionTest from '../components/Debug/SupabaseConnectionTest';
import EmailSMTPTest from '../components/Debug/EmailSMTPTest';
import FileManagerDebug from '../components/Debug/FileManagerDebug';
import ProductSync from '../components/Admin/ProductSync';
import Footer from '../components/Footer';
import { Bug } from 'lucide-react';

const Debug: React.FC = () => {
  return (
    <>
      <div className="space-y-6">
        <div className="text-center">
          <div className="flex items-center justify-center mb-4">
            <Bug className="h-8 w-8 text-red-600 mr-2" />
            <h1 className="text-3xl font-bold text-gray-900">Debug Tools</h1>
          </div>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Diagnostic tools to troubleshoot Stripe, File Manager, and system connectivity issues.
          </p>
        </div>

        <StripeConnectionTest />
        <SupabaseConnectionTest />
        <EmailSMTPTest />
        <FileManagerDebug />
        <ProductSync />
      </div>
      <Footer />
    </>
  );
};

export default Debug;