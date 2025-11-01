import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { products } from '../../stripe-config';
import { useOrderFormAutoSave } from '../../hooks/useOrderFormAutoSave';
import { useShippingOptions } from '../../hooks/useShippingOptions';
import { AutoSaveIndicator } from './AutoSaveIndicator';
import DraftRestoreModal from './DraftRestoreModal';
import FolderSelectionModal from '../FileManager/FolderSelectionModal';
import FileManager, { SavedFile, UserFolder } from '../FileManager/FileManager';
import FilePreview from '../FileManager/FilePreview';
import Footer from '../Footer';
import {
  Upload, Package, MapPin, CreditCard, Plus, Trash2,
  FileText, Building, User, Mail, Phone, Eye, Download, X,
  AlertTriangle, CheckCircle, Calculator, Folder, Star, StarOff
} from 'lucide-react';

interface OrderItem {
  id: string;
  artworkName: string;
  artworkUrl: string;
  fileType: string;
  fileSize: number;
  numberOfSheets: number;
  pricePerSheet: number;
  totalPrice: number;
  productId: string;
  productName: string;
  productDescription: string;
  imageLoadError?: boolean;
  printerAssigned?: string | null;
  choke?: number | null;
  eclosionMode?: string | null;
  eclosionType?: string | null;
}

interface Address {
  name: string;
  company: string;
  address_line_1: string;
  address_line_2: string;
  city: string;
  postal_code: string;
  country: string;
}

interface SavedAddress extends Address {
  id: string;
  address_name: string;
  is_default: boolean;
  created_at: string;
}

const OrderForm: React.FC = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editOrderId = searchParams.get('edit');
  const isReorder = searchParams.get('reorder') === 'true';
  const fromBasket = searchParams.get('fromBasket') === 'true';
  const customerId = searchParams.get('customerId');

  // Auto-save hook
  const {
    autoSaveState,
    performAutoSave,
    markAsChanged,
    clearAutoSave,
    forceSave,
    showDraftModal,
    draftData,
    restoreDraft,
    discardDraft,
    cancelDraftRestore,
    loadOrderData,
  } = useOrderFormAutoSave({ enabled: !editOrderId });

  // Form state
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [deliveryAddress, setDeliveryAddress] = useState<Address>({
    name: '',
    company: '',
    address_line_1: '',
    address_line_2: '',
    city: '',
    postal_code: '',
    country: 'UK'
  });
  const [billingAddress, setBillingAddress] = useState<Address>({
    name: '',
    company: '',
    address_line_1: '',
    address_line_2: '',
    city: '',
    postal_code: '',
    country: 'UK'
  });
  const [deliveryOption, setDeliveryOption] = useState('dpd-next-day');
  const [companyName, setCompanyName] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [useBillingAsDelivery, setUseBillingAsDelivery] = useState(true);

  // UI state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [previewSavedFile, setPreviewSavedFile] = useState<SavedFile | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<SavedFile[]>([]);
  const [showFileManager, setShowFileManager] = useState(false);

  // Folder selection state
  const [showFolderSelectionModal, setShowFolderSelectionModal] = useState(false);
  const [filesToAssignFolder, setFilesToAssignFolder] = useState<SavedFile[]>([]);
  const [isAssigningFolder, setIsAssigningFolder] = useState(false);
  const [folders, setFolders] = useState<UserFolder[]>([]);

  // Saved addresses state
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressName, setAddressName] = useState('');
  const [savingAddress, setSavingAddress] = useState(false);

  // Fetch saved addresses
  const fetchSavedAddresses = async () => {
    try {
      const { data, error } = await supabase
        .from('saved_addresses')
        .select('*')
        .eq('user_id', profile?.id)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSavedAddresses(data || []);

      // Auto-load default address if no address is currently set
      const defaultAddress = data?.find(addr => addr.is_default);
      if (defaultAddress && !deliveryAddress.name) {
        loadSavedAddress(defaultAddress.id);
      }
    } catch (err: any) {
      console.error('Failed to fetch saved addresses:', err);
    }
  };

  // Load a saved address
  const loadSavedAddress = (addressId: string) => {
    const address = savedAddresses.find(addr => addr.id === addressId);
    if (address) {
      setSelectedAddressId(addressId);
      setDeliveryAddress({
        name: address.name,
        company: address.company || '',
        address_line_1: address.address_line_1,
        address_line_2: address.address_line_2 || '',
        city: address.city,
        postal_code: address.postal_code,
        country: address.country
      });
      markAsChanged();
    }
  };

  // Save current address
  const saveCurrentAddress = async () => {
    if (!addressName.trim()) return;

    setSavingAddress(true);
    try {
      const { error } = await supabase
        .from('saved_addresses')
        .insert({
          user_id: profile?.id,
          address_name: addressName,
          name: deliveryAddress.name,
          company: deliveryAddress.company || null,
          address_line_1: deliveryAddress.address_line_1,
          address_line_2: deliveryAddress.address_line_2 || null,
          city: deliveryAddress.city,
          postal_code: deliveryAddress.postal_code,
          country: deliveryAddress.country,
          is_default: savedAddresses.length === 0 // First address becomes default
        });

      if (error) throw error;

      setAddressName('');
      setShowAddressForm(false);
      await fetchSavedAddresses();
    } catch (err: any) {
      setError('Failed to save address: ' + err.message);
    } finally {
      setSavingAddress(false);
    }
  };

  // Set address as default
  const setAsDefaultAddress = async (addressId: string) => {
    try {
      // Remove default from all addresses
      await supabase
        .from('saved_addresses')
        .update({ is_default: false })
        .eq('user_id', profile?.id);

      // Set new default
      const { error } = await supabase
        .from('saved_addresses')
        .update({ is_default: true })
        .eq('id', addressId);

      if (error) throw error;
      await fetchSavedAddresses();
    } catch (err: any) {
      setError('Failed to set default address: ' + err.message);
    }
  };

  // Delete address
  const deleteAddress = async (addressId: string) => {
    if (!window.confirm('Are you sure you want to delete this address?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('saved_addresses')
        .delete()
        .eq('id', addressId);

      if (error) throw error;
      await fetchSavedAddresses();
    } catch (err: any) {
      setError('Failed to delete address: ' + err.message);
    }
  };

  // Load shipping options from database
  const { shippingOptions, getShippingCost } = useShippingOptions();

  // Load profile data
  useEffect(() => {
    if (profile) {
      setCompanyName(profile.company_name || '');
      setCustomerName(profile.customer_name || '');
    }
  }, [profile]);

  // Handle customer reorders
  useEffect(() => {
    if (isReorder) {
      // Check for admin-initiated reorder first
      if (customerId) {
        console.log('🔄 Loading admin-initiated reorder for customer:', customerId);
        const savedData = localStorage.getItem(`orderForm_draft_${customerId}`);
        if (savedData) {
          try {
            const reorderData = JSON.parse(savedData);
            console.log('📦 Restoring reorder data:', reorderData);

            setOrderItems(reorderData.orderItems || []);
            setDeliveryAddress(reorderData.deliveryAddress || deliveryAddress);
            setBillingAddress(reorderData.billingAddress || billingAddress);
            setDeliveryOption(reorderData.deliveryOption || 'dpd-next-day');
            setCompanyName(reorderData.companyName || companyName);
            setCustomerName(reorderData.customerName || customerName);
            setNotes(reorderData.notes || '');

            localStorage.removeItem(`orderForm_draft_${customerId}`);

            const newSearchParams = new URLSearchParams(searchParams);
            newSearchParams.delete('reorder');
            newSearchParams.delete('customerId');
            navigate(`/?${newSearchParams.toString()}`, { replace: true });

            console.log('✅ Reorder data loaded successfully');
          } catch (err) {
            console.error('❌ Failed to parse reorder data:', err);
          }
        }
      } else {
        // Handle regular customer reorder from sessionStorage
        console.log('🔄 Loading customer reorder...');
        const savedData = sessionStorage.getItem('reorderData');
        if (savedData) {
          try {
            const reorderData = JSON.parse(savedData);
            console.log('📦 Restoring reorder data:', reorderData);

            // Map the reorder data to order items with eclosion settings
            const items: OrderItem[] = reorderData.orderItems.map((item: any) => ({
              id: item.id,
              artworkName: item.artworkName,
              artworkUrl: item.artworkUrl,
              fileType: item.fileType || 'image/png',
              fileSize: item.fileSize || 0,
              numberOfSheets: item.numberOfSheets,
              pricePerSheet: item.pricePerSheet || 6.55,
              totalPrice: (item.numberOfSheets || 1) * (item.pricePerSheet || 6.55),
              productId: item.productId || '',
              productName: item.productName || '',
              productDescription: item.productDescription || '',
              printerAssigned: item.printerAssigned || null,
              choke: item.choke || null,
              eclosionMode: item.eclosionMode || null,
              eclosionType: item.eclosionType || null
            }));

            setOrderItems(items);
            if (reorderData.deliveryAddress) {
              setDeliveryAddress(reorderData.deliveryAddress);
            }

            // Clear sessionStorage after loading
            sessionStorage.removeItem('reorderData');

            const newSearchParams = new URLSearchParams(searchParams);
            newSearchParams.delete('reorder');
            navigate(`/orders/new${newSearchParams.toString() ? `?${newSearchParams.toString()}` : ''}`, { replace: true });

            console.log('✅ Reorder data loaded successfully');
          } catch (err) {
            console.error('❌ Failed to parse reorder data:', err);
          }
        }
      }
    }
  }, [isReorder, customerId, searchParams, navigate]);

  // Handle restoration from basket navigation
  useEffect(() => {
    if (fromBasket && profile?.id && draftData) {
      console.log('🔙 Restoring order from basket navigation...');

      // Automatically restore the draft data since user is coming back from basket
      setOrderItems(draftData.orderItems || []);
      setDeliveryAddress(draftData.deliveryAddress || {
        street: '',
        city: '',
        postcode: '',
        country: 'United Kingdom'
      });
      setBillingAddress(draftData.billingAddress || {
        street: '',
        city: '',
        postcode: '',
        country: 'United Kingdom'
      });
      setDeliveryOption(draftData.deliveryOption || 'dpd-next-day');
      setCompanyName(draftData.companyName || '');
      setCustomerName(draftData.customerName || '');
      setNotes(draftData.notes || '');

      console.log('✅ Order data auto-restored from basket');

      // Close the draft modal since we're auto-restoring
      cancelDraftRestore();

      // Clear the fromBasket flag from URL without changing the path
      const newSearchParams = new URLSearchParams(searchParams);
      newSearchParams.delete('fromBasket');
      const queryString = newSearchParams.toString();
      navigate(`/orders/new${queryString ? `?${queryString}` : ''}`, { replace: true });
    }
  }, [fromBasket, profile?.id, draftData, cancelDraftRestore, searchParams, navigate]);

  // Load folders
  useEffect(() => {
    if (profile?.id) {
      fetchFolders();
      fetchSavedAddresses();
    }
  }, [profile?.id]);

  const fetchFolders = async () => {
    try {
      const { data, error } = await supabase
        .from('user_folders')
        .select('*')
        .eq('user_id', profile?.id)
        .order('name');

      if (error) throw error;

      // Build hierarchical structure
      const folderMap = new Map();
      const rootFolders: UserFolder[] = [];

      data?.forEach(folder => {
        folderMap.set(folder.id, { ...folder, children: [] });
      });

      data?.forEach(folder => {
        if (folder.parent_id) {
          const parent = folderMap.get(folder.parent_id);
          if (parent) {
            parent.children.push(folderMap.get(folder.id));
          }
        } else {
          rootFolders.push(folderMap.get(folder.id));
        }
      });

      setFolders(rootFolders);
    } catch (err: any) {
      console.error('Failed to load folders:', err);
    }
  };

  // Handle new files uploaded that need folder assignment
  const handleNewFilesUploaded = useCallback((newlyUploadedFiles: SavedFile[]) => {
    setFilesToAssignFolder(newlyUploadedFiles);
    setShowFolderSelectionModal(true);
  }, []);

  // Handle folder assignment
  const handleFolderAssigned = async (selectedFolder: UserFolder | null) => {
    setIsAssigningFolder(true);
    try {
      // Update each file with the selected folder
      for (const file of filesToAssignFolder) {
        const { error } = await supabase
          .from('saved_files')
          .update({
            folder_id: selectedFolder?.id || null,
            folder_path: selectedFolder?.path || '',
            updated_at: new Date().toISOString()
          })
          .eq('id', file.id);

        if (error) throw error;
      }

      // Add files to order items
      // Default product: DTF Sheet {1m} 560*1000mm
      const defaultProduct = products.find(p => p.id === 'prod_Sj3ZpYdoiVwPsz');

      const newOrderItems: OrderItem[] = filesToAssignFolder.map((file, index) => {
        return {
          id: (orderItems.length + index + 1).toString(),
          artworkName: file.name,
          artworkUrl: file.file_url,
          fileType: file.file_type,
          fileSize: file.file_size,
          numberOfSheets: 1,
          pricePerSheet: defaultProduct?.price || 6.55,
          totalPrice: defaultProduct?.price || 6.55,
          productId: defaultProduct?.id || '',
          productName: defaultProduct?.name || '',
          productDescription: defaultProduct?.description || '',
        };
      });

      setOrderItems(prev => [...prev, ...newOrderItems]);
      markAsChanged();

      // Clear folder selection state
      setFilesToAssignFolder([]);
      setShowFolderSelectionModal(false);
    } catch (err: any) {
      setError('Failed to assign folder: ' + err.message);
    } finally {
      setIsAssigningFolder(false);
    }
  };

  // Handle draft restoration
  const handleRestoreDraft = useCallback(() => {
    const restored = restoreDraft();
    if (restored) {
      setOrderItems(restored.orderItems || []);
      setDeliveryAddress(restored.deliveryAddress || deliveryAddress);
      setBillingAddress(restored.billingAddress || billingAddress);
      setDeliveryOption(restored.deliveryOption || 'dpd-next-day');
      setCompanyName(restored.companyName || companyName);
      setCustomerName(restored.customerName || customerName);
      setNotes(restored.notes || '');
    }
  }, [restoreDraft, deliveryAddress, billingAddress, companyName, customerName]);

  // Auto-save when form data changes
  useEffect(() => {
    if (!showDraftModal && orderItems.length > 0) {
      const formData = {
        orderItems,
        deliveryAddress,
        billingAddress,
        deliveryOption,
        companyName,
        customerName,
        notes,
      };
      performAutoSave(formData);
    }
  }, [orderItems, deliveryAddress, billingAddress, deliveryOption, companyName, customerName, notes, performAutoSave, showDraftModal]);

  // Handle file selection from file manager
  const handleFileSelect = (file: SavedFile) => {
    if (selectedFiles.find(f => f.id === file.id)) {
      setSelectedFiles(prev => prev.filter(f => f.id !== file.id));
    } else {
      setSelectedFiles(prev => [...prev, file]);
    }
  };

  // Add selected files to order
  const addSelectedFilesToOrder = () => {
    const newOrderItems: OrderItem[] = selectedFiles.map((file, index) => {
      const defaultProduct = products[4]; // Default to 1m sheet
      return {
        id: (orderItems.length + index + 1).toString(),
        artworkName: file.name,
        artworkUrl: file.file_url,
        fileType: file.file_type,
        fileSize: file.file_size,
        numberOfSheets: 1,
        pricePerSheet: defaultProduct.price || 6.55,
        totalPrice: defaultProduct.price || 6.55,
        productId: defaultProduct.id,
        productName: defaultProduct.name,
        productDescription: defaultProduct.description,
      };
    });

    setOrderItems(prev => [...prev, ...newOrderItems]);
    setSelectedFiles([]);
    setShowFileManager(false);
    markAsChanged();
  };

  // Calculate totals
  const subtotal = orderItems.reduce((sum, item) => sum + item.totalPrice, 0);
  const shippingCost = getShippingCost(deliveryOption);
  const vatAmount = (subtotal + shippingCost) * 0.2;
  const totalAmount = subtotal + vatAmount + shippingCost;

  // Update item
  const updateOrderItem = (id: string, updates: Partial<OrderItem>) => {
    setOrderItems(prev => prev.map(item => {
      if (item.id === id) {
        const updated = { ...item, ...updates };
        if ('numberOfSheets' in updates || 'pricePerSheet' in updates) {
          updated.totalPrice = updated.numberOfSheets * updated.pricePerSheet;
        }
        return updated;
      }
      return item;
    }));
    markAsChanged();
  };

  // Remove item
  const removeOrderItem = (id: string) => {
    setOrderItems(prev => prev.filter(item => item.id !== id));
    markAsChanged();
  };

  // Fetch last printer and choke settings used for a specific artwork file
  const fetchLastPrinterUsed = async (artworkFileName: string): Promise<{ printer: string | null; choke: number | null }> => {
    try {
      console.log('🔍 Fetching last printer/choke used for:', artworkFileName);

      const { data, error } = await supabase
        .from('order_items')
        .select('printer_assigned, choke')
        .eq('artwork_file_name', artworkFileName)
        .not('printer_assigned', 'is', null)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.warn('⚠️ Error fetching printer history:', error);
        return { printer: null, choke: null };
      }

      const lastPrinter = data?.printer_assigned || null;
      const lastChoke = data?.choke || null;
      console.log('🖨️ Last settings used:', { printer: lastPrinter, choke: lastChoke });
      return { printer: lastPrinter, choke: lastChoke };
    } catch (err) {
      console.warn('⚠️ Failed to fetch printer history:', err);
      return { printer: null, choke: null };
    }
  };

  // Submit order
  const handleSubmit = async () => {
    if (orderItems.length === 0) {
      setError('Please add at least one item to your order');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Generate unique order number with MMB-P- prefix
      const orderNumber = await generateOrderNumber();
      
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: profile?.id,
          order_number: orderNumber,
          company_name: companyName,
          customer_name: customerName,
          total_amount: totalAmount,
          vat_amount: vatAmount,
          shipping_amount: shippingCost,
          status: 'pending',
          delivery_address: JSON.stringify(deliveryAddress),
          billing_address: JSON.stringify(useBillingAsDelivery ? deliveryAddress : billingAddress),
          delivery_option: deliveryOption,
          order_date: new Date().toISOString()
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // Add order items (admin fields like printer_assigned, choke, eclosion are NOT set here)
      for (const item of orderItems) {
        const { error: itemError } = await supabase
          .from('order_items')
          .insert({
            order_id: order.id,
            artwork_file_name: item.artworkName,
            artwork_file_url: item.artworkUrl,
            number_of_sheets: item.numberOfSheets,
            price_per_sheet: item.pricePerSheet,
            total_price: item.totalPrice,
            product_id: item.productId,
            product_name: item.productName,
            product_description: item.productDescription
          });

        if (itemError) throw itemError;
      }

      clearAutoSave();
      navigate(`/basket?orderId=${order.id}`);
    } catch (err: any) {
      setError('Failed to create order: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Generate unique order number with MMB-P- prefix
  const generateOrderNumber = async (): Promise<string> => {
    try {
      const maxRetries = 10;

      for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
          console.log(`🔢 Generating order number, attempt ${attempt + 1}/${maxRetries}`);

          // Generate date prefix
          const today = new Date();
          const year = today.getFullYear().toString().slice(-2);
          const month = (today.getMonth() + 1).toString().padStart(2, '0');
          const day = today.getDate().toString().padStart(2, '0');
          const datePrefix = `${year}${month}${day}`;

          // Get ALL orders for today and find the highest increment
          const { data: todaysOrders, error } = await supabase
            .from('orders')
            .select('order_number')
            .like('order_number', `MMB-P-${datePrefix}%`)
            .order('order_number', { ascending: false });

          if (error) {
            console.error('❌ Error fetching today\'s orders:', error);
            throw error;
          }

          // Find the highest increment for today
          let nextIncrement = 1;
          if (todaysOrders && todaysOrders.length > 0) {
            console.log(`📊 Found ${todaysOrders.length} orders for today`);

            // Parse all increments and find the maximum
            const increments = todaysOrders
              .map(order => {
                const parts = order.order_number.split('-');
                const lastPart = parts[parts.length - 1];
                return parseInt(lastPart) || 0;
              })
              .filter(num => !isNaN(num));

            if (increments.length > 0) {
              const maxIncrement = Math.max(...increments);
              nextIncrement = maxIncrement + 1;
              console.log(`📈 Highest increment: ${maxIncrement}, using: ${nextIncrement}`);
            }
          } else {
            console.log('📋 No orders found for today, starting at 001');
          }

          const candidateNumber = `MMB-P-${datePrefix}-${nextIncrement.toString().padStart(3, '0')}`;
          console.log(`🎯 Generated candidate number: ${candidateNumber}`);

          // Double-check uniqueness
          const { data: existingOrder, error: checkError } = await supabase
            .from('orders')
            .select('id')
            .eq('order_number', candidateNumber)
            .maybeSingle();

          if (checkError) {
            console.error('❌ Error checking uniqueness:', checkError);
            throw checkError;
          }

          if (!existingOrder) {
            console.log(`✅ Order number ${candidateNumber} is unique`);
            return candidateNumber;
          }

          // If number exists, continue to next attempt with exponential backoff
          console.warn(`⚠️ Number ${candidateNumber} already exists, retrying...`);
          await new Promise(resolve => setTimeout(resolve, 50 * Math.pow(2, attempt)));
        } catch (retryError) {
          console.error(`❌ Attempt ${attempt + 1} failed:`, retryError);
          if (attempt === maxRetries - 1) {
            throw retryError;
          }
          await new Promise(resolve => setTimeout(resolve, 100 * (attempt + 1)));
        }
      }

      throw new Error('Failed to generate unique order number after multiple attempts');
    } catch (error) {
      console.error('❌ Critical error generating order number:', error);
      // Fallback to timestamp-based number with high uniqueness
      const timestamp = Date.now().toString();
      const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
      const fallbackNumber = `MMB-P-${timestamp.slice(-8)}-${random}`;
      console.log(`🆘 Using fallback number: ${fallbackNumber}`);
      return fallbackNumber;
    }
  };

  const formatPrice = (amount: number, currency: string = 'GBP') => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  return (
    <>
      <div className="space-y-8">
        {/* Header */}
        <div className="bg-white shadow-lg rounded-lg overflow-hidden">
          <div className="px-8 py-3 text-white" style={{ backgroundColor: '#000000' }}>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold">Create New Order</h1>
                <p className="text-gray-100 mt-1">Upload artwork and configure your DTF transfer order</p>
              </div>
              <AutoSaveIndicator autoSaveState={autoSaveState} />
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

        {/* File Upload Section */}
        <div className="bg-white shadow-lg rounded-lg overflow-hidden">
          <div className="px-8 py-3 bg-green-600 text-white">
            <h2 className="text-xl font-bold flex items-center">
              <Upload className="h-6 w-6 mr-3" />
              Upload Artwork Files
            </h2>
          </div>
          <div className="p-8">
            {/* DTF Transfer Advice */}
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0 mt-2"></div>
                <div className="text-sm text-blue-800">
                  <p className="font-medium mb-1">DTF Transfer Best Practice:</p>
                  <p>
                    For the best DTF transfer results, it's good practice to make files only with one type of artwork, 
                    so the printer white under base can be set perfectly for that design specifically.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              {/* Upload Methods */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Direct Upload */}
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 hover:border-green-400 transition-colors">
                  <div className="text-center">
                    <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Upload Files to Website Order</h3>
                    <p className="text-sm text-gray-600 mb-4">
                      Use the File Manager to upload and organize your artwork files
                    </p>
                    <button
                      onClick={() => setShowFileManager(true)}
                      className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Upload & Select Files
                    </button>
                  </div>
                </div>

                {/* File Manager */}
                <div className="border-2 border-gray-300 rounded-lg p-6">
                  <div className="text-center">
                    <Folder className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Use Saved Files</h3>
                    <p className="text-sm text-gray-600 mb-4">
                      Select from your previously uploaded artwork files
                    </p>
                    <button
                      onClick={() => setShowFileManager(true)}
                      className="inline-flex items-center px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
                    >
                      <Folder className="h-4 w-4 mr-2" />
                      Browse Files
                    </button>
                  </div>
                </div>
              </div>

              {/* Selected Files Count */}
              {selectedFiles.length > 0 && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-medium text-green-900">
                        {selectedFiles.length} file{selectedFiles.length !== 1 ? 's' : ''} selected
                      </span>
                    </div>
                    <button
                      onClick={addSelectedFilesToOrder}
                      className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                    >
                      Add to Order
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Order Items */}
        {orderItems.length > 0 && (
          <div className="bg-white shadow-lg rounded-lg overflow-hidden">
            <div className="px-8 py-3 text-white" style={{ backgroundColor: '#000000' }}>
              <h2 className="text-xl font-bold flex items-center">
                <Package className="h-6 w-6 mr-3" />
                Order Items ({orderItems.length})
              </h2>
            </div>
            <div className="p-8">
              <div className="space-y-6">
                {orderItems.map((item, index) => (
                  <div key={item.id} className="border border-gray-200 rounded-lg p-6">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      {/* Item Number */}
                      <div className="lg:col-span-1">
                        <div className="text-center font-bold text-gray-500">
                          #{index + 1}
                        </div>
                      </div>

                      {/* File Preview */}
                      <div className="lg:col-span-2">
                        <div className="w-24 h-36 bg-gray-100 border-2 border-gray-200 rounded-lg overflow-hidden flex items-center justify-center relative">
                          {item.artworkUrl && item.artworkName.toLowerCase().match(/\.(jpg|jpeg|png|gif|webp)$/i) && !item.imageLoadError ? (
                            <img 
                              src={item.artworkUrl} 
                              alt={item.artworkName}
                              className="w-full h-full object-cover"
                              key={item.artworkUrl} // Force re-render when URL changes
                              onLoad={() => {
                                console.log('✅ Image loaded successfully:', item.artworkName);
                                updateOrderItem(item.id, { imageLoadError: false });
                              }}
                              onError={(e) => {
                                console.error('❌ Image failed to load:', item.artworkName, 'URL:', item.artworkUrl);
                                updateOrderItem(item.id, { imageLoadError: true });
                              }}
                            />
                          ) : (
                            <FileText className="h-8 w-8 text-gray-400" />
                          )}
                        </div>
                      </div>

                      {/* File Info */}
                      <div className="lg:col-span-3">
                        <div className="space-y-2">
                          <div className="font-medium text-gray-900">{item.artworkName}</div>
                          <div className="text-sm text-gray-600">DTF Transfer File</div>
                          <div className="flex space-x-2">
                            <button
                              onClick={() => {
                                console.log('🔍 Preview button clicked for:', item.artworkName);
                                console.log('📊 Item data:', item);
                                
                                const savedFileForPreview: SavedFile = {
                                  id: item.id,
                                  name: item.artworkName,
                                  original_name: item.artworkName,
                                  file_path: '',
                                  file_url: item.artworkUrl,
                                  file_size: item.fileSize || 0,
                                  file_type: item.fileType || 'image/png',
                                  folder_id: null,
                                  folder_path: '',
                                  thumbnail_url: null,
                                  created_at: new Date().toISOString(),
                                  updated_at: new Date().toISOString()
                                };
                                
                                console.log('🏗️ Constructed SavedFile object:', savedFileForPreview);
                                setPreviewSavedFile(savedFileForPreview);
                              }}
                              className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200"
                            >
                              <Eye className="h-3 w-3 inline mr-1" />
                              Preview
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Product Selection */}
                      <div className="lg:col-span-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Product Type
                        </label>
                        <select
                          value={item.productId}
                          onChange={(e) => {
                            const product = products.find(p => p.id === e.target.value);
                            if (product) {
                              updateOrderItem(item.id, {
                                productId: product.id,
                                productName: product.name,
                                productDescription: product.description,
                                pricePerSheet: product.price || 6.55
                              });
                            }
                          }}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                        >
                          <option value="" disabled>Select Product</option>
                          {products.map(product => (
                            <option key={product.id} value={product.id}>
                              {product.name} - {formatPrice(product.price || 0)}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Quantity */}
                      <div className="lg:col-span-1">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Sheets
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="999"
                          value={item.numberOfSheets}
                          onChange={(e) => {
                            updateOrderItem(item.id, { numberOfSheets: parseInt(e.target.value) || 1 });
                            markAsChanged();
                          }}
                          className="w-full px-2 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 text-center"
                        />
                      </div>
                    </div>

                    {/* Eclosion Section - Only show if item has saved eclosion settings */}
                    {(item.eclosionMode || item.eclosionType) && (
                      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 bg-gray-50 p-4 rounded-lg">
                        <div className="lg:col-span-3">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Eclosion Mode
                          </label>
                          <select
                            value={item.eclosionMode || ''}
                            onChange={(e) => {
                              updateOrderItem(item.id, { eclosionMode: e.target.value || null });
                              markAsChanged();
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
                          >
                            <option value="">Select Mode</option>
                            <option value="Normal">Normal</option>
                            <option value="Off">Off</option>
                            <option value="Light">Light</option>
                            <option value="Depth">Depth</option>
                            <option value="Super">Super</option>
                          </select>
                        </div>

                        <div className="lg:col-span-3">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Eclosion Type
                          </label>
                          <select
                            value={item.eclosionType || ''}
                            onChange={(e) => {
                              updateOrderItem(item.id, { eclosionType: e.target.value || null });
                              markAsChanged();
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
                          >
                            <option value="">Select Type</option>
                            <option value="Fog Type">Fog Type</option>
                            <option value="Strong A">Strong A</option>
                            <option value="Strong B">Strong B</option>
                            <option value="Fix Type">Fix Type</option>
                            <option value="Rand Type">Rand Type</option>
                            <option value="Asymmetry">Asymmetry</option>
                          </select>
                        </div>

                        <div className="lg:col-span-6 flex items-end">
                          <div className="text-xs text-gray-500">
                            Previously saved eclosion settings for this artwork
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="mt-2 grid grid-cols-1 lg:grid-cols-12 gap-4">
                      {/* Actions */}
                      <div className="lg:col-span-1">
                        <div className="text-center">
                          <div className="text-lg font-bold text-gray-900 mb-2">
                            {formatPrice(item.totalPrice)}
                          </div>
                          {item.lastPrinterUsed && (
                            <div className="mb-2 px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                              Last: {item.lastPrinterUsed}
                            </div>
                          )}
                          <button
                            onClick={() => removeOrderItem(item.id)}
                            className="text-red-600 hover:text-red-800 p-1"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Customer Information */}
        <div className="bg-white shadow-lg rounded-lg overflow-hidden">
          <div className="px-8 py-3 text-white" style={{ backgroundColor: '#000000' }}>
            <h2 className="text-xl font-bold flex items-center">
              <User className="h-6 w-6 mr-3" />
              Customer Information
            </h2>
          </div>
          <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Building className="h-4 w-4 inline mr-2" />
                  Company Name
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => {
                    setCompanyName(e.target.value);
                    markAsChanged();
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <User className="h-4 w-4 inline mr-2" />
                  Customer Name
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    markAsChanged();
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>
            </div>
          </div>
        </div>

        {/* Delivery Address */}
        <div className="bg-white shadow-lg rounded-lg overflow-hidden">
          <div className="px-8 py-3 text-white" style={{ backgroundColor: '#000000' }}>
            <h2 className="text-xl font-bold flex items-center">
              <MapPin className="h-6 w-6 mr-3" />
              Delivery Address
            </h2>
          </div>
          <div className="p-8">
            {/* Saved Addresses Section */}
            {savedAddresses.length > 0 && (
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Saved Addresses</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  {savedAddresses.map((address) => (
                    <div
                      key={address.id}
                      className={`border-2 rounded-lg p-4 cursor-pointer transition-colors ${
                        selectedAddressId === address.id
                          ? 'border-green-500 bg-green-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => loadSavedAddress(address.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <h4 className="font-medium text-gray-900">{address.address_name}</h4>
                            {address.is_default && (
                              <Star className="h-4 w-4 text-yellow-500 fill-current" />
                            )}
                          </div>
                          <div className="text-sm text-gray-600 space-y-1">
                            <p>{address.name}</p>
                            {address.company && <p>{address.company}</p>}
                            <p>{address.address_line_1}</p>
                            {address.address_line_2 && <p>{address.address_line_2}</p>}
                            <p>{address.city}, {address.postal_code}</p>
                          </div>
                        </div>
                        <div className="flex flex-col space-y-1">
                          {!address.is_default && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setAsDefaultAddress(address.id);
                              }}
                              className="text-xs text-gray-500 hover:text-yellow-600"
                              title="Set as default"
                            >
                              <StarOff className="h-3 w-3" />
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteAddress(address.id);
                            }}
                            className="text-xs text-red-500 hover:text-red-700"
                            title="Delete address"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm text-gray-600">
                    {selectedAddressId ? 'Using saved address' : 'Enter new address below'}
                  </span>
                  {selectedAddressId && (
                    <button
                      onClick={() => {
                        setSelectedAddressId('');
                        setDeliveryAddress({
                          name: '',
                          company: '',
                          address_line_1: '',
                          address_line_2: '',
                          city: '',
                          postal_code: '',
                          country: 'UK'
                        });
                      }}
                      className="text-sm text-blue-600 hover:text-blue-800"
                    >
                      Enter new address
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Address Form */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
                <input
                  type="text"
                  value={deliveryAddress.name}
                  onChange={(e) => {
                    setDeliveryAddress(prev => ({ ...prev, name: e.target.value }));
                    setSelectedAddressId(''); // Clear selection when manually editing
                    markAsChanged();
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Company (Optional)</label>
                <input
                  type="text"
                  value={deliveryAddress.company}
                  onChange={(e) => {
                    setDeliveryAddress(prev => ({ ...prev, company: e.target.value }));
                    setSelectedAddressId(''); // Clear selection when manually editing
                    markAsChanged();
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Address Line 1</label>
                <input
                  type="text"
                  value={deliveryAddress.address_line_1}
                  onChange={(e) => {
                    setDeliveryAddress(prev => ({ ...prev, address_line_1: e.target.value }));
                    setSelectedAddressId(''); // Clear selection when manually editing
                    markAsChanged();
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Address Line 2 (Optional)</label>
                <input
                  type="text"
                  value={deliveryAddress.address_line_2}
                  onChange={(e) => {
                    setDeliveryAddress(prev => ({ ...prev, address_line_2: e.target.value }));
                    setSelectedAddressId(''); // Clear selection when manually editing
                    markAsChanged();
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
                <input
                  type="text"
                  value={deliveryAddress.city}
                  onChange={(e) => {
                    setDeliveryAddress(prev => ({ ...prev, city: e.target.value }));
                    setSelectedAddressId(''); // Clear selection when manually editing
                    markAsChanged();
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Postal Code</label>
                <input
                  type="text"
                  value={deliveryAddress.postal_code}
                  onChange={(e) => {
                    setDeliveryAddress(prev => ({ ...prev, postal_code: e.target.value }));
                    setSelectedAddressId(''); // Clear selection when manually editing
                    markAsChanged();
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>
            </div>

            {/* Save Address Section */}
            {!selectedAddressId && deliveryAddress.name && deliveryAddress.address_line_1 && deliveryAddress.city && deliveryAddress.postal_code && (
              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium text-blue-900">Save this address for future orders?</h4>
                    <p className="text-sm text-blue-700">You can quickly select it next time</p>
                  </div>
                  <button
                    onClick={() => setShowAddressForm(true)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                  >
                    Save Address
                  </button>
                </div>

                {showAddressForm && (
                  <div className="mt-4 p-4 bg-white rounded-lg border">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Address Name (e.g., "Home", "Office", "Warehouse")
                    </label>
                    <div className="flex space-x-3">
                      <input
                        type="text"
                        value={addressName}
                        onChange={(e) => setAddressName(e.target.value)}
                        placeholder="Enter a name for this address"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button
                        onClick={saveCurrentAddress}
                        disabled={savingAddress || !addressName.trim()}
                        className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 transition-colors"
                      >
                        {savingAddress ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        onClick={() => {
                          setShowAddressForm(false);
                          setAddressName('');
                        }}
                        className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Order Summary */}
        <div className="bg-white shadow-lg rounded-lg overflow-hidden">
          <div className="px-8 py-3 bg-green-600 text-white">
            <h2 className="text-xl font-bold flex items-center">
              <Calculator className="h-6 w-6 mr-3" />
              Order Summary
            </h2>
          </div>
          <div className="p-8">
            <div className="space-y-4">
              <div className="flex justify-between">
                <span>Subtotal (excl. VAT):</span>
                <span className="font-medium">{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping & Handling:</span>
                <span className="font-medium">{formatPrice(shippingCost)}</span>
              </div>
              <div className="flex justify-between">
                <span>VAT (20%):</span>
                <span className="font-medium">{formatPrice(vatAmount)}</span>
              </div>
              <div className="border-t pt-4">
                <div className="flex justify-between text-xl font-bold">
                  <span>Total (incl. VAT):</span>
                  <span className="text-green-600">{formatPrice(totalAmount)}</span>
                </div>
              </div>
            </div>

            <button
              onClick={handleSubmit}
              disabled={loading || orderItems.length === 0}
              className="w-full mt-8 flex items-center justify-center space-x-2 px-8 py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-bold text-lg"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
              ) : (
                <CreditCard className="h-6 w-6" />
              )}
              <span>{loading ? 'Creating Order...' : 'Continue to Payment'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* File Manager Modal */}
      {showFileManager && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-[95vw] h-[90vh] overflow-hidden shadow-xl">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="text-lg font-semibold">Select Files from Library</h3>
              <button
                onClick={() => setShowFileManager(false)}
                className="p-2 text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="h-[calc(100%-80px)]">
              <FileManager
                onFileSelect={handleFileSelect}
                selectedFiles={selectedFiles}
                multiSelect={true}
                showUploader={true}
                forceFolderSelection={false}
                onNewFilesUploaded={handleNewFilesUploaded}
                className="h-full border-0 shadow-none rounded-none"
              />
              {selectedFiles.length > 0 && (
                <div className="absolute bottom-4 left-4 right-4 bg-white border border-gray-200 rounded-lg p-4 shadow-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-medium text-gray-900">
                        {selectedFiles.length} file{selectedFiles.length !== 1 ? 's' : ''} selected
                      </span>
                    </div>
                    <button
                      onClick={addSelectedFilesToOrder}
                      className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors font-medium"
                    >
                      Add to Order
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Folder Selection Modal */}
      <FolderSelectionModal
        isOpen={showFolderSelectionModal}
        onClose={() => setShowFolderSelectionModal(false)}
        onSelectFolder={handleFolderAssigned}
        files={filesToAssignFolder}
        folders={folders}
        loading={isAssigningFolder}
      />

      {/* Draft Restore Modal */}
      <DraftRestoreModal
        isOpen={showDraftModal}
        onRestore={handleRestoreDraft}
        onDiscard={discardDraft}
        onCancel={cancelDraftRestore}
        lastSaved={draftData?.lastSaved ? new Date(draftData.lastSaved) : null}
        itemCount={draftData?.orderItems?.length || 0}
      />

      {/* File Preview Modal */}
      {previewSavedFile && (
        <FilePreview
          file={previewSavedFile}
          onClose={() => setPreviewSavedFile(null)}
        />
      )}

      <Footer />
    </>
  );
};

export default OrderForm;