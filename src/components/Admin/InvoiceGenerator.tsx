import React from 'react';
import jsPDF from 'jspdf';

interface Order {
  id: string;
  order_number: string;
  company_name: string;
  customer_name: string;
  total_amount: number;
  vat_amount: number;
  shipping_amount: number;
  created_at: string;
  delivery_address: any;
  billing_address: any;
  order_items: any[];
  profiles: {
    email: string;
    phone: string;
  };
}

export const generateInvoicePDF = async (order: Order) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;

  // Colors
  const darkGray = [0, 0, 0];
  const lightGray = [128, 128, 128];

  // Load and add logo
  try {
    const logoUrl = 'https://megamerchbranding.co.uk/cdn/shop/files/Mega_Merch_Branding_Logo.png?v=1731922319&width=300';
    const response = await fetch(logoUrl);
    const blob = await response.blob();
    const logoData = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });

    // Add logo image (adjust size as needed)
    doc.addImage(logoData, 'PNG', 15, 10, 50, 20);
  } catch (error) {
    console.error('Failed to load logo, using text fallback:', error);
    // Fallback to text if logo fails to load
    doc.setFontSize(20);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 179, 113);
    doc.text('MEGA MERCH', 15, 20);
    doc.text('BRANDING', 15, 28);
  }

  // Invoice number and date - top right
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...darkGray);
  doc.text(`GB481799338 / Tax Invoice #${order.order_number}`, pageWidth - 15, 15, { align: 'right' });
  doc.text(new Date(order.created_at).toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' }), pageWidth - 15, 22, { align: 'right' });

  // Horizontal line separator
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(15, 40, pageWidth - 15, 40);

  // Three column section: SHIPPING ADDRESS, CUSTOMER, PAYMENT METHOD
  let yPos = 50;
  const colWidth = (pageWidth - 30) / 3;

  // SHIPPING ADDRESS
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('SHIPPING ADDRESS', 15, yPos);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const deliveryAddress = JSON.parse(order.delivery_address);
  doc.text(deliveryAddress.name, 15, yPos + 7);
  if (deliveryAddress.company) doc.text(deliveryAddress.company, 15, yPos + 12);
  doc.text(deliveryAddress.address_line_1, 15, yPos + 17);
  if (deliveryAddress.address_line_2) doc.text(deliveryAddress.address_line_2, 15, yPos + 22);
  doc.text(deliveryAddress.city, 15, yPos + 27);
  doc.text(deliveryAddress.postal_code, 15, yPos + 32);
  doc.text('United Kingdom', 15, yPos + 37);
  doc.text(`Tel. ${order.profiles?.phone || 'N/A'}`, 15, yPos + 42);

  // CUSTOMER
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('CUSTOMER', 15 + colWidth, yPos);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(order.customer_name, 15 + colWidth, yPos + 7);
  doc.text(order.company_name, 15 + colWidth, yPos + 12);
  const billingAddress = JSON.parse(order.billing_address);
  doc.text(billingAddress.address_line_1, 15 + colWidth, yPos + 17);
  if (billingAddress.address_line_2) doc.text(billingAddress.address_line_2, 15 + colWidth, yPos + 22);
  doc.text(billingAddress.city, 15 + colWidth, yPos + 27);
  doc.text(billingAddress.postal_code, 15 + colWidth, yPos + 32);
  doc.text('United Kingdom', 15 + colWidth, yPos + 37);
  doc.text(`Tel. ${order.profiles?.phone || 'N/A'}`, 15 + colWidth, yPos + 42);

  // PAYMENT METHOD & SHIPPING METHOD (right column)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('PAYMENT METHOD', 15 + colWidth * 2, yPos);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Visa (****)', 15 + colWidth * 2, yPos + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('SHIPPING METHOD', 15 + colWidth * 2, yPos + 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const shippingMethod = order.delivery_option || 'DPD Local DPD - Next day delivery';
  doc.text(shippingMethod, 15 + colWidth * 2, yPos + 24);
  doc.text('UK Mainland', 15 + colWidth * 2, yPos + 29);
  if (order.tracking_number) {
    doc.text(order.tracking_number, 15 + colWidth * 2, yPos + 34);
  }

  // Separator line
  yPos = 105;
  doc.setDrawColor(0, 0, 0);
  doc.line(15, yPos, pageWidth - 15, yPos);

  // Items table
  yPos = 115;

  // Table header
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...darkGray);
  doc.text('ITEMS', 15, yPos);
  doc.text('PRICE', 130, yPos, { align: 'right' });
  doc.text('QTY', 150, yPos, { align: 'right' });
  doc.text('ITEM TOTAL', pageWidth - 15, yPos, { align: 'right' });

  yPos += 5;

  // Items
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  order.order_items.forEach((item, index) => {
    const itemYStart = yPos;

    // Product name
    doc.setFont('helvetica', 'normal');
    doc.text('DTF Transfer Sheet 560mm x 1000mm (File', 15, yPos);
    yPos += 5;
    doc.text('Uploader)', 15, yPos);
    yPos += 5;

    // File names
    doc.setFontSize(8);
    const fileName = item.artwork_file_name;
    doc.text(fileName, 15, yPos);
    yPos += 5;

    // Price, Qty, Total on the right - aligned with first line of product
    doc.setFontSize(9);
    doc.text(`£${item.price_per_sheet.toFixed(2)}`, 130, itemYStart, { align: 'right' });
    doc.text(`${item.number_of_sheets}`, 150, itemYStart, { align: 'right' });
    doc.text(`£${item.total_price.toFixed(2)}`, pageWidth - 15, itemYStart, { align: 'right' });

    yPos += 5;
  });

  // Separator line before totals
  doc.setDrawColor(0, 0, 0);
  doc.line(15, yPos, pageWidth - 15, yPos);

  yPos += 10;
  const subtotal = order.total_amount - order.vat_amount - order.shipping_amount;

  // Totals - right aligned
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);

  doc.text('Subtotal', pageWidth - 60, yPos);
  doc.text(`£${subtotal.toFixed(2)}`, pageWidth - 15, yPos, { align: 'right' });

  yPos += 7;
  doc.text('Shipping', pageWidth - 60, yPos);
  doc.text(`£${order.shipping_amount.toFixed(2)}`, pageWidth - 15, yPos, { align: 'right' });

  yPos += 7;
  doc.text('GB VAT % 20.0%', pageWidth - 60, yPos);
  doc.text(`£${order.vat_amount.toFixed(2)}`, pageWidth - 15, yPos, { align: 'right' });

  yPos += 10;
  // Total - slightly emphasized but not bold
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('TOTAL (GBP)', pageWidth - 60, yPos);
  doc.text(`£${order.total_amount.toFixed(2)}`, pageWidth - 15, yPos, { align: 'right' });

  yPos += 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Total paid', pageWidth - 60, yPos);
  doc.text(`£${order.total_amount.toFixed(2)}`, pageWidth - 15, yPos, { align: 'right' });

  // Bottom line separator
  yPos += 10;
  doc.setDrawColor(0, 0, 0);
  doc.line(pageWidth - 80, yPos, pageWidth - 15, yPos);

  // Thank you message
  yPos += 15;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...darkGray);
  doc.text('Thank you for shopping with us!', pageWidth / 2, yPos, { align: 'center' });

  // Company footer information
  yPos += 10;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Mega Merch Branding Ltd', pageWidth / 2, yPos, { align: 'center' });

  yPos += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Unit 9, Space Business Centre, Olympus Park, Quedgeley, Gloucester , ENG, GL2 4AL, United Kingdom', pageWidth / 2, yPos, { align: 'center' });

  yPos += 5;
  doc.text('hello@megamerchbranding.co.uk', pageWidth / 2, yPos, { align: 'center' });

  yPos += 5;
  doc.text('megamerchbranding.co.uk', pageWidth / 2, yPos, { align: 'center' });
  
  // Save the PDF
  const fileName = `Invoice_${order.order_number}_${order.company_name.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
  doc.save(fileName);
};

export const generatePackingSheetPDF = async (order: Order) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;

  // Colors
  const darkGray = [0, 0, 0];
  const lightGray = [128, 128, 128];

  // Load and add logo
  try {
    const logoUrl = 'https://megamerchbranding.co.uk/cdn/shop/files/Mega_Merch_Branding_Logo.png?v=1731922319&width=300';
    const response = await fetch(logoUrl);
    const blob = await response.blob();
    const logoData = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });

    // Add logo image
    doc.addImage(logoData, 'PNG', 15, 10, 50, 20);
  } catch (error) {
    console.error('Failed to load logo, using text fallback:', error);
    // Fallback to text if logo fails to load
    doc.setFontSize(20);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 179, 113);
    doc.text('MEGA MERCH', 15, 20);
    doc.text('BRANDING', 15, 28);
  }

  // Packing Sheet title and order info - top right
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...darkGray);
  doc.text(`PACKING SHEET - Order #${order.order_number}`, pageWidth - 15, 15, { align: 'right' });
  doc.text(new Date(order.created_at).toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' }), pageWidth - 15, 22, { align: 'right' });

  // Horizontal line separator
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(15, 40, pageWidth - 15, 40);

  // Pre-fetch all image data for thumbnails
  console.log('🖼️ Pre-fetching image data for thumbnails...');
  const imageDataMap = new Map();

  for (const item of order.order_items) {
    const fileName = item.artwork_file_name.toLowerCase();
    const isImage = fileName.endsWith('.jpg') || fileName.endsWith('.jpeg') ||
                   fileName.endsWith('.png') || fileName.endsWith('.gif') ||
                   fileName.endsWith('.webp');

    if (isImage && item.artwork_file_url) {
      try {
        console.log(`📥 Fetching image: ${item.artwork_file_name}`);
        const response = await fetch(item.artwork_file_url);
        if (response.ok) {
          const blob = await response.blob();
          const dataUrl = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.readAsDataURL(blob);
          });
          imageDataMap.set(item.id, dataUrl);
          console.log(`✅ Image loaded: ${item.artwork_file_name}`);
        } else {
          console.warn(`⚠️ Failed to fetch image: ${item.artwork_file_name} (${response.status})`);
        }
      } catch (error) {
        console.warn(`⚠️ Error fetching image ${item.artwork_file_name}:`, error);
      }
    }
  }

  console.log(`🎯 Successfully loaded ${imageDataMap.size} images for thumbnails`);
  
  // Order Information Section
  let yPos = 50;
  const colWidth = (pageWidth - 30) / 2;

  // ORDER DETAILS
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('ORDER DETAILS', 15, yPos);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Order Number: ${order.order_number}`, 15, yPos + 7);
  doc.text(`Order Date: ${new Date(order.created_at).toLocaleDateString('en-GB')}`, 15, yPos + 12);
  doc.text(`Status: ${order.status.toUpperCase()}`, 15, yPos + 17);
  doc.text(`Total Items: ${order.order_items.length}`, 15, yPos + 22);
  doc.text(`Total Sheets: ${order.order_items.reduce((sum, item) => sum + item.number_of_sheets, 0)}`, 15, yPos + 27);

  // CUSTOMER
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('CUSTOMER', 15 + colWidth, yPos);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(order.customer_name, 15 + colWidth, yPos + 7);
  doc.text(order.company_name, 15 + colWidth, yPos + 12);
  doc.text(`Email: ${order.profiles?.email || 'N/A'}`, 15 + colWidth, yPos + 17);
  doc.text(`Phone: ${order.profiles?.phone || 'N/A'}`, 15 + colWidth, yPos + 22);
  
  // Separator line
  yPos = 85;
  doc.setDrawColor(0, 0, 0);
  doc.line(15, yPos, pageWidth - 15, yPos);

  // Delivery Address
  yPos = 95;
  const deliveryAddress = JSON.parse(order.delivery_address);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('DELIVERY ADDRESS', 15, yPos);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(deliveryAddress.name, 15, yPos + 7);
  if (deliveryAddress.company) doc.text(deliveryAddress.company, 15, yPos + 12);
  doc.text(deliveryAddress.address_line_1, 15, yPos + 17);
  if (deliveryAddress.address_line_2) doc.text(deliveryAddress.address_line_2, 15, yPos + 22);
  doc.text(deliveryAddress.city, 15, yPos + 27);
  doc.text(deliveryAddress.postal_code, 15, yPos + 32);
  doc.text('United Kingdom', 15, yPos + 37);
  
  // Items Section
  yPos = 145;
  doc.setDrawColor(0, 0, 0);
  doc.line(15, yPos, pageWidth - 15, yPos);

  yPos += 10;

  // Table header
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('ITEM', 45, yPos);
  doc.text('QTY', 135, yPos);
  doc.text('PRINTED', 150, yPos);
  doc.text('QUALITY', 167, yPos);
  doc.text('PACKED', 185, yPos);

  yPos += 5;
  doc.line(15, yPos, pageWidth - 15, yPos);
  yPos += 10;

  // Items with thumbnails
  order.order_items.forEach((item, index) => {
    const itemStartY = yPos;

    // Thumbnail on the left
    const thumbSize = 15;
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.3);
    doc.rect(15, yPos - 3, thumbSize, thumbSize);

    // Check if we have image data for this item
    const fileName = item.artwork_file_name.toLowerCase();
    const isImage = fileName.endsWith('.jpg') || fileName.endsWith('.jpeg') ||
                   fileName.endsWith('.png') || fileName.endsWith('.gif') ||
                   fileName.endsWith('.webp');

    if (isImage && imageDataMap.has(item.id)) {
      try {
        const imageData = imageDataMap.get(item.id);
        doc.addImage(
          imageData,
          'JPEG',
          15.5,
          yPos - 2.5,
          thumbSize - 1,
          thumbSize - 1,
          undefined,
          'FAST'
        );
      } catch (error) {
        // Thumbnail placeholder if error
        doc.setFillColor(240, 240, 240);
        doc.rect(15.5, yPos - 2.5, thumbSize - 1, thumbSize - 1, 'F');
      }
    } else {
      // Placeholder for non-image files
      doc.setFillColor(245, 245, 245);
      doc.rect(15.5, yPos - 2.5, thumbSize - 1, thumbSize - 1, 'F');
    }

    // Item number and name
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const itemText = `${index + 1}. ${item.artwork_file_name}`;
    const maxWidth = 80;
    const splitText = doc.splitTextToSize(itemText, maxWidth);
    doc.text(splitText, 35, yPos + 2);

    // Quantity (sheets)
    doc.text(`${item.number_of_sheets}`, 138, yPos + 5);

    // Printed checkbox - tighter spacing
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.3);
    doc.rect(155, yPos + 2, 5, 5);

    // Quality checkbox
    doc.rect(172, yPos + 2, 5, 5);

    // Packed checkbox
    doc.rect(188, yPos + 2, 5, 5);

    yPos += Math.max(thumbSize + 3, splitText.length * 4 + 8);
  });
  
  // Quality Control Checklist
  yPos += 10;
  doc.setDrawColor(0, 0, 0);
  doc.line(15, yPos, pageWidth - 15, yPos);

  yPos += 10;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('QUALITY CONTROL CHECKLIST', 15, yPos);

  yPos += 10;

  const qcItems = [
    'All items printed correctly',
    'No smudges, scratches or defects',
    'Correct quantities',
    'Order matches customer requirements'
  ];

  // Display checkboxes horizontally across the page
  const itemWidth = (pageWidth - 30) / 2; // Two items per row
  let xPos = 15;
  let rowCount = 0;

  qcItems.forEach((item, index) => {
    doc.setDrawColor(0, 0, 0);
    doc.rect(xPos, yPos - 3, 5, 5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(item, xPos + 8, yPos);

    rowCount++;
    if (rowCount === 2) {
      // Move to next row
      yPos += 8;
      xPos = 15;
      rowCount = 0;
    } else {
      // Move to next column
      xPos += itemWidth;
    }
  });

  // Adjust yPos if we ended mid-row
  if (rowCount > 0) {
    yPos += 8;
  }
  
  // Signatures Section
  yPos += 10;
  doc.setDrawColor(0, 0, 0);
  doc.line(15, yPos, pageWidth - 15, yPos);

  yPos += 10;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('SIGN-OFF', 15, yPos);

  yPos += 10;

  // Signature boxes
  const boxWidth = (pageWidth - 45) / 3;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.3);
  doc.rect(15, yPos, boxWidth, 20);
  doc.rect(15 + boxWidth + 7.5, yPos, boxWidth, 20);
  doc.rect(15 + 2 * (boxWidth + 7.5), yPos, boxWidth, 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Printed By:', 20, yPos + 5);
  doc.text('Date: ___________', 20, yPos + 17);

  doc.text('Quality Check:', 20 + boxWidth + 7.5, yPos + 5);
  doc.text('Date: ___________', 20 + boxWidth + 7.5, yPos + 17);

  doc.text('Packed By:', 20 + 2 * (boxWidth + 7.5), yPos + 5);
  doc.text('Date: ___________', 20 + 2 * (boxWidth + 7.5), yPos + 17);

  // Company footer
  yPos += 35;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Mega Merch Branding Ltd', pageWidth / 2, yPos, { align: 'center' });

  yPos += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('hello@megamerchbranding.co.uk', pageWidth / 2, yPos, { align: 'center' });

  yPos += 5;
  doc.text('megamerchbranding.co.uk', pageWidth / 2, yPos, { align: 'center' });
  
  // PAGE 2 - ARTWORK THUMBNAILS
  doc.addPage();

  // Load logo again for page 2
  try {
    const logoUrl = 'https://megamerchbranding.co.uk/cdn/shop/files/Mega_Merch_Branding_Logo.png?v=1731922319&width=300';
    const response = await fetch(logoUrl);
    const blob = await response.blob();
    const logoData = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
    doc.addImage(logoData, 'PNG', 15, 10, 50, 20);
  } catch (error) {
    doc.setFontSize(20);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 179, 113);
    doc.text('MEGA MERCH', 15, 20);
    doc.text('BRANDING', 15, 28);
  }

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...darkGray);
  doc.text('ARTWORK THUMBNAILS', pageWidth - 15, 15, { align: 'right' });
  doc.text(`Order #${order.order_number}`, pageWidth - 15, 22, { align: 'right' });

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(15, 35, pageWidth - 15, 35);
  
  // Calculate thumbnail layout (5 across)
  const thumbnailsPerRow = 5;
  const thumbnailSize = 30; // 30mm squares
  const thumbnailSpacing = (pageWidth - 30 - (thumbnailsPerRow * thumbnailSize)) / (thumbnailsPerRow - 1);
  const startX = 15;
  let currentY = 50;
  
  // Group items into rows
  const itemsPerRow = thumbnailsPerRow;
  const rows = [];
  for (let i = 0; i < order.order_items.length; i += itemsPerRow) {
    rows.push(order.order_items.slice(i, i + itemsPerRow));
  }
  
  rows.forEach((row, rowIndex) => {
    row.forEach((item, colIndex) => {
      const x = startX + (colIndex * (thumbnailSize + thumbnailSpacing));
      const y = currentY;
      
      // Thumbnail border
      doc.setDrawColor(100, 100, 100);
      doc.setLineWidth(0.5);
      doc.rect(x, y, thumbnailSize, thumbnailSize);
      
      // Add actual image or placeholder
      const fileName = item.artwork_file_name.toLowerCase();
      const isImage = fileName.endsWith('.jpg') || fileName.endsWith('.jpeg') || 
                     fileName.endsWith('.png') || fileName.endsWith('.gif') || 
                     fileName.endsWith('.webp');
      
      if (isImage && imageDataMap.has(item.id)) {
        try {
          // Add the actual image
          const imageData = imageDataMap.get(item.id);
          doc.addImage(
            imageData, 
            'JPEG', // jsPDF will auto-detect format
            x + 2, // Small padding from border
            y + 2, // Small padding from border
            thumbnailSize - 4, // Width with padding
            thumbnailSize - 4, // Height with padding
            undefined, // alias
            'MEDIUM' // compression
          );
          console.log(`🖼️ Added image to PDF: ${item.artwork_file_name}`);
        } catch (error) {
          console.warn(`⚠️ Error adding image to PDF: ${item.artwork_file_name}`, error);
          // Fallback to placeholder
          doc.setFillColor(240, 240, 240);
          doc.rect(x + 1, y + 1, thumbnailSize - 2, thumbnailSize - 2, 'F');
          
          doc.setFontSize(8);
          doc.setTextColor(100, 100, 100);
          doc.text('IMAGE', x + thumbnailSize/2, y + thumbnailSize/2 - 3, { align: 'center' });
          doc.text('ERROR', x + thumbnailSize/2, y + thumbnailSize/2 + 3, { align: 'center' });
        }
      } else if (isImage) {
        // Image file but failed to load - show placeholder
        doc.setFillColor(240, 240, 240);
        doc.rect(x + 1, y + 1, thumbnailSize - 2, thumbnailSize - 2, 'F');
        
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        doc.text('IMAGE', x + thumbnailSize/2, y + thumbnailSize/2 - 3, { align: 'center' });
        doc.text('PREVIEW', x + thumbnailSize/2, y + thumbnailSize/2 + 3, { align: 'center' });
      } else {
        // Non-image file - show file type icon
        doc.setFillColor(250, 250, 250);
        doc.rect(x + 1, y + 1, thumbnailSize - 2, thumbnailSize - 2, 'F');
        
        // File type indicator
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        const fileExt = fileName.split('.').pop()?.toUpperCase() || 'FILE';
        doc.text(fileExt, x + thumbnailSize/2, y + thumbnailSize/2 - 3, { align: 'center' });
        doc.text('FILE', x + thumbnailSize/2, y + thumbnailSize/2 + 3, { align: 'center' });
      }
      
      // Add white background behind image for better contrast
      if (isImage && imageDataMap.has(item.id)) {
        doc.setFillColor(255, 255, 255);
        doc.rect(x + 1, y + 1, thumbnailSize - 2, thumbnailSize - 2, 'F');
        
        try {
          const imageData = imageDataMap.get(item.id);
          doc.addImage(
            imageData, 
            'JPEG',
            x + 2,
            y + 2,
            thumbnailSize - 4,
            thumbnailSize - 4,
            undefined,
            'MEDIUM'
          );
        } catch (error) {
          // Fallback text if image fails
          doc.setFontSize(8);
          doc.setTextColor(100, 100, 100);
          doc.text('IMAGE', x + thumbnailSize/2, y + thumbnailSize/2 - 3, { align: 'center' });
          doc.text('ERROR', x + thumbnailSize/2, y + thumbnailSize/2 + 3, { align: 'center' });
        }
      }
      
      // Item number
      doc.setFillColor(41, 98, 255);
      doc.circle(x + 5, y + 5, 3, 'F');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text((rowIndex * itemsPerRow + colIndex + 1).toString(), x + 5, y + 6.5, { align: 'center' });
      
      // File name (truncated)
      doc.setFontSize(7);
      doc.setTextColor(0, 0, 0);
      const maxNameLength = 15;
      const displayName = item.artwork_file_name.length > maxNameLength 
        ? item.artwork_file_name.substring(0, maxNameLength) + '...'
        : item.artwork_file_name;
      doc.text(displayName, x + thumbnailSize/2, y + thumbnailSize + 5, { align: 'center' });
      
      // Sheet count - prominent display
      doc.setFillColor(255, 255, 0);
      doc.rect(x + thumbnailSize - 12, y + thumbnailSize - 8, 12, 8, 'F');
      doc.setDrawColor(0, 0, 0);
      doc.rect(x + thumbnailSize - 12, y + thumbnailSize - 8, 12, 8);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      doc.text(`${item.number_of_sheets}`, x + thumbnailSize - 6, y + thumbnailSize - 3, { align: 'center' });
    });
    
    currentY += thumbnailSize + 15; // Move to next row
  });
  
  // Page 2 Footer with instructions
  doc.setFillColor(248, 249, 250);
  doc.rect(0, pageHeight - 20, pageWidth, 20, 'F');
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  doc.text('Use these thumbnails to verify artwork matches customer requirements before printing', pageWidth / 2, pageHeight - 10, { align: 'center' });
  doc.text('Yellow boxes show sheet quantities for each artwork file', pageWidth / 2, pageHeight - 5, { align: 'center' });
  
  // Save the PDF
  doc.save(`PackingSheet_${order.order_number}_${order.company_name.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
};