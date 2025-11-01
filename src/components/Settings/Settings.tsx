import React, { useState } from 'react';
import { useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { User, Building, Mail, Phone, Upload, X, Image } from 'lucide-react';
import { useAutoSave, AutoSaveIndicator } from '../../utils/autoSave';
import { useDebounce } from '../../hooks/useDebounce';

const Settings: React.FC = () => {
  const { profile, refreshProfile } = useAuth();
  const { autoSaveState, withAutoSave } = useAutoSave();
  const [formData, setFormData] = useState({
    company_name: '',
    customer_name: '',
    email: '',
    phone: '',
  });
  const [initialLoad, setInitialLoad] = useState(true);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);

  // Update form data when profile loads
  useEffect(() => {
    if (profile) {
      setFormData({
        company_name: profile.company_name || '',
        customer_name: profile.customer_name || '',
        email: profile.email || '',
        phone: profile.phone || '',
      });
      if (profile.company_logo_url) {
        setLogoPreview(profile.company_logo_url);
      }
      setInitialLoad(false);
    }
  }, [profile]);

  // Auto-save function
  const saveProfile = async () => {
    if (!profile?.id) {
      console.warn('Profile not loaded, skipping auto-save');
      return;
    }

    await withAutoSave(async () => {
      const { error } = await supabase
        .from('profiles')
        .update({
          company_name: formData.company_name,
          customer_name: formData.customer_name,
          phone: formData.phone,
          updated_at: new Date().toISOString(),
        })
        .eq('id', profile.id);

      if (error) throw error;

      // Refresh profile to update sidebar
      await refreshProfile();
    }, 'Profile settings');
  };

  // Debounced auto-save when form data changes
  useDebounce(
    () => {
      if (!initialLoad && profile?.id) {
        saveProfile();
      }
    },
    1000, // 1 second delay
    [formData.company_name, formData.customer_name, formData.phone]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setLogoError('Please upload an image file');
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      setLogoError('Image must be smaller than 2MB');
      return;
    }

    setLogoError(null);
    setLogoFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setLogoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const uploadLogo = async () => {
    if (!logoFile || !profile?.id) return;

    setUploadingLogo(true);
    setLogoError(null);

    try {
      // Delete old logo if exists
      if (profile.company_logo_url) {
        const oldPath = profile.company_logo_url.split('/').pop();
        if (oldPath) {
          await supabase.storage
            .from('company-logos')
            .remove([`${profile.id}/${oldPath}`]);
        }
      }

      // Upload new logo
      const fileExt = logoFile.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `${profile.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('company-logos')
        .upload(filePath, logoFile);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('company-logos')
        .getPublicUrl(filePath);

      // Update profile
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ company_logo_url: publicUrl })
        .eq('id', profile.id);

      if (updateError) throw updateError;

      // Refresh profile to get new logo URL
      await refreshProfile();

      setLogoFile(null);
    } catch (error: any) {
      console.error('Error uploading logo:', error);
      setLogoError(error.message || 'Failed to upload logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  const removeLogo = async () => {
    if (!profile?.id || !profile.company_logo_url) return;

    setUploadingLogo(true);
    setLogoError(null);

    try {
      // Delete from storage
      const oldPath = profile.company_logo_url.split('/').pop();
      if (oldPath) {
        await supabase.storage
          .from('company-logos')
          .remove([`${profile.id}/${oldPath}`]);
      }

      // Update profile
      const { error } = await supabase
        .from('profiles')
        .update({ company_logo_url: null })
        .eq('id', profile.id);

      if (error) throw error;

      // Refresh profile
      await refreshProfile();

      setLogoPreview(null);
      setLogoFile(null);
    } catch (error: any) {
      console.error('Error removing logo:', error);
      setLogoError(error.message || 'Failed to remove logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="max-w-2xl mx-auto">
      <div className="bg-white shadow-lg rounded-lg overflow-hidden">
        <div className="px-6 py-4 text-white" style={{ backgroundColor: '#000000' }}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">Account Settings</h2>
              <p className="text-gray-100">Update your profile information</p>
            </div>
            <AutoSaveIndicator autoSaveState={autoSaveState} />
          </div>
        </div>

        <div className="p-6 space-y-6">
          {autoSaveState.status === 'error' && autoSaveState.error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
              Auto-save failed: {autoSaveState.error}
            </div>
          )}

          {/* Company Logo Upload */}
          <div className="border-b border-gray-200 pb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              <div className="flex items-center space-x-2">
                <Image className="h-4 w-4" />
                <span>Company Logo</span>
              </div>
            </label>

            <div className="flex items-start space-x-4">
              {/* Logo Preview */}
              <div className="flex-shrink-0">
                {logoPreview ? (
                  <div className="relative group">
                    <img
                      src={logoPreview}
                      alt="Company logo"
                      className="w-24 h-24 object-contain border-2 border-gray-300 rounded-lg bg-white"
                    />
                    {!uploadingLogo && (
                      <button
                        onClick={removeLogo}
                        className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Remove logo"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center bg-gray-50">
                    <Image className="h-8 w-8 text-gray-400" />
                  </div>
                )}
              </div>

              {/* Upload Controls */}
              <div className="flex-1">
                <div className="flex items-center space-x-3">
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoChange}
                      className="hidden"
                      disabled={uploadingLogo}
                    />
                    <div className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md flex items-center space-x-2 transition-colors">
                      <Upload className="h-4 w-4" />
                      <span className="text-sm font-medium">Choose File</span>
                    </div>
                  </label>

                  {logoFile && (
                    <button
                      onClick={uploadLogo}
                      disabled={uploadingLogo}
                      className="px-4 py-2 bg-black hover:bg-gray-800 text-white rounded-md text-sm font-medium disabled:opacity-50 transition-colors"
                    >
                      {uploadingLogo ? 'Uploading...' : 'Upload'}
                    </button>
                  )}
                </div>

                <p className="text-xs text-gray-500 mt-2">
                  Recommended: Square image, PNG or JPG, max 2MB
                </p>

                {logoError && (
                  <p className="text-xs text-red-600 mt-2">{logoError}</p>
                )}

                {logoFile && !logoError && (
                  <p className="text-xs text-green-600 mt-2">
                    Ready to upload: {logoFile.name}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="company_name" className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center space-x-2">
                  <Building className="h-4 w-4" />
                  <span>Company Name</span>
                </div>
              </label>
              <input
                type="text"
                name="company_name"
                id="company_name"
                value={formData.company_name}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-gray-500"
              />
            </div>

            <div>
              <label htmlFor="customer_name" className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center space-x-2">
                  <User className="h-4 w-4" />
                  <span>Customer Name</span>
                </div>
              </label>
              <input
                type="text"
                name="customer_name"
                id="customer_name"
                value={formData.customer_name}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-gray-500"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center space-x-2">
                  <Mail className="h-4 w-4" />
                  <span>Email Address</span>
                </div>
              </label>
              <input
                type="email"
                name="email"
                id="email"
                value={formData.email}
                disabled
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-600"
              />
              <p className="text-sm text-gray-500 mt-1">Email cannot be changed</p>
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center space-x-2">
                  <Phone className="h-4 w-4" />
                  <span>Phone Number</span>
                </div>
              </label>
              <input
                type="tel"
                name="phone"
                id="phone"
                value={formData.phone}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-gray-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-gray-200">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex-1 mr-4">
              <div className="flex items-center space-x-2 text-blue-800">
                <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                <span className="text-sm font-medium">Auto-save enabled</span>
              </div>
            </div>

            <button
              onClick={saveProfile}
              disabled={autoSaveState.status === 'saving'}
              className="px-6 py-2 bg-black hover:bg-gray-800 text-white rounded-md font-medium disabled:opacity-50 transition-colors"
            >
              {autoSaveState.status === 'saving' ? 'Saving...' : 'Save Now'}
            </button>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};

export default Settings;