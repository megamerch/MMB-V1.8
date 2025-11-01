// Debug utility for OrderForm issues
export const debugOrderCreation = (formData: any, orderItems: any[], profile: any) => {
  console.group('🔍 Order Creation Debug');
  
  // Check required fields
  const requiredFields = {
    'Company Name': formData?.company_name || formData?.companyName,
    'Customer Name': formData?.customer_name || formData?.customerName,
    'User Profile': profile?.id,
    'Order Items': orderItems?.length > 0,
  };
  
  console.log('📋 Required Fields Check:');
  Object.entries(requiredFields).forEach(([field, value]) => {
    const status = value ? '✅' : '❌';
    console.log(`${status} ${field}:`, value);
  });
  
  // Check order items
  if (orderItems?.length > 0) {
    console.log('📦 Order Items:');
    orderItems.forEach((item, index) => {
      console.log(`Item ${index + 1}:`, {
        artwork_file_name: item.artwork_file_name || item.artworkName,
        artwork_file_url: item.artwork_file_url || item.artworkUrl,
        number_of_sheets: item.number_of_sheets || item.numberOfSheets,
        price_per_sheet: item.price_per_sheet,
        total_price: item.total_price,
      });
    });
  }
  
  // Check delivery address
  console.log('🏠 Delivery Address:', formData?.delivery_address || formData?.deliveryAddress);
  
  // Check totals
  console.log('💰 Order Totals:', {
    total_amount: formData?.total_amount,
    vat_amount: formData?.vat_amount,
    shipping_amount: formData?.shipping_amount,
  });
  
  console.groupEnd();
  
  // Return validation result
  const isValid = Object.values(requiredFields).every(Boolean);
  return {
    isValid,
    missingFields: Object.entries(requiredFields)
      .filter(([, value]) => !value)
      .map(([field]) => field),
  };
};

export const debugSupabaseError = (error: any) => {
  console.group('❌ Supabase Error Debug');
  console.error('Error object:', error);
  console.log('Error message:', error?.message);
  console.log('Error details:', error?.details);
  console.log('Error hint:', error?.hint);
  console.log('Error code:', error?.code);
  console.groupEnd();
};