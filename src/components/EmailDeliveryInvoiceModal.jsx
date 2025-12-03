import React, { useState, useEffect } from 'react';
import { Mail, Send, X, CheckCircle, AlertCircle, FileText, Package, Truck } from 'lucide-react';
import { formatCurrency } from '../utils/format.js';
import { useShop } from '../contexts/ShopContext.jsx';

export const EmailDeliveryInvoiceModal = ({
  isOpen,
  onClose,
  deliveryData,
  cartItems,
  total,
  invoiceNumber,
  onSendEmail
}) => {
  const { settings: shopSettings } = useShop();
  const [email, setEmail] = useState(deliveryData?.customer?.email || '');
  const [subject, setSubject] = useState(`Invoice Pengiriman - ${shopSettings?.name || 'Raka Shop'}`);
  const [message, setMessage] = useState(`Halo ${deliveryData?.customer?.name || 'Pelanggan'}!\n\nTerima kasih telah melakukan pemesanan di ${shopSettings?.name || 'Raka Shop'}.\n\nBerikut adalah invoice pengiriman pesanan Anda:`);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Get customer data from deliveryData
  const customerData = deliveryData?.customer;

  // Debug customer data
  console.log('📧 EmailDeliveryInvoiceModal - deliveryData:', deliveryData);
  console.log('📧 EmailDeliveryInvoiceModal - customerData:', customerData);
  console.log('📧 EmailDeliveryInvoiceModal - customer address:', customerData?.address);
  console.log('📧 EmailDeliveryInvoiceModal - deliveryData address:', deliveryData?.address);
  console.log('📧 EmailDeliveryInvoiceModal - cartItems count:', cartItems?.length);
  console.log('📧 EmailDeliveryInvoiceModal - cartItems structure:', cartItems);
  if (cartItems && cartItems.length > 0) {
    console.log('📧 EmailDeliveryInvoiceModal - first item structure:', cartItems[0]);
  }

  // Update email content when shop settings change
  useEffect(() => {
    if (shopSettings) {
      setSubject(`Invoice Pengiriman - ${shopSettings.name || 'Raka Shop'}`);
      setMessage(`Halo ${customerData?.name || 'Pelanggan'}!\n\nTerima kasih telah melakukan pemesanan di ${shopSettings.name || 'Raka Shop'}.\n\nBerikut adalah invoice pengiriman pesanan Anda:`);
    }
  }, [shopSettings, customerData?.name]);

  // Update email field when customer data changes
  useEffect(() => {
    if (customerData?.email) {
      setEmail(customerData.email);
    }
  }, [customerData]);

  // Handler untuk email input
  const handleEmailChange = (e) => {
    setEmail(e.target.value);
    setError('');
    setSuccess('');
  };

  // Handler untuk subject input
  const handleSubjectChange = (e) => {
    setSubject(e.target.value);
    setError('');
    setSuccess('');
  };

  // Handler untuk message input
  const handleMessageChange = (e) => {
    setMessage(e.target.value);
    setError('');
    setSuccess('');
  };

  const validateEmail = (email) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const handleSendEmail = async () => {
    setError('');
    setSuccess('');

    // Validate email
    if (!email.trim()) {
      setError('Email harus diisi');
      return;
    }

    if (!validateEmail(email)) {
      setError('Format email tidak valid');
      return;
    }

    setSending(true);

    try {
      console.log('📧 Email invoice modal: Mengirim invoice untuk pelanggan:', customerData?.name || 'Pelanggan');
      console.log('📧 Email invoice modal: Email tujuan:', email);

      const result = await onSendEmail({
        to: email,
        subject: subject,
        message: message,
        customerName: customerData?.name || 'Pelanggan',
        // Include complete delivery data for backend processing
        deliveryInfo: {
          invoiceNumber: invoiceNumber,
          customer: customerData,
          address: customerData?.address || deliveryData?.address || 'Alamat tidak tersedia',
          cartItems: cartItems || [],
          total: total || 0,
          paymentMethod: deliveryData?.paymentMethod || 'cod'
        }
      });

      console.log('📧 Email invoice modal: received result:', result);
      console.log('📧 Email invoice modal: result.success:', result?.success);

      // Check if result exists and has success property
      if (result && result.success === true) {
        console.log('✅ Email invoice modal received success result:', result);
        setError(''); // Clear any existing error
        setSuccess('Invoice berhasil dikirim ke email!');
        setTimeout(() => {
          onClose();
          setEmail('');
          setSubject(`Invoice Pembayaran - ${shopSettings?.name || 'Raka Shop'}`);
          setMessage(`Halo ${customerData?.name || 'Pelanggan'}!\n\nTerima kasih telah melakukan pemesanan di ${shopSettings?.name || 'Raka Shop'}.\n\nBerikut adalah invoice pengiriman pesanan Anda:`);
          setSuccess('');
        }, 2000);
      } else if (result && result.success === false) {
        console.log('❌ Email invoice modal received explicit error result:', result);
        setSuccess(''); // Clear any existing success
        setError(result?.message || 'Gagal mengirim invoice');
      } else if (!result) {
        console.log('❌ Email invoice modal received no result');
        setSuccess(''); // Clear any existing success
        setError('Tidak ada response dari server');
      } else {
        console.log('❌ Email invoice modal received unexpected result format:', result);
        setSuccess(''); // Clear any existing success
        setError(result?.message || 'Format response tidak valid');
      }
    } catch (error) {
      const errorMessage = error.message || 'Terjadi kesalahan saat mengirim invoice';
      setError(errorMessage);
      console.error('Error sending invoice email:', error);
    } finally {
      setSending(false);
    }
  };

  const handleClose = () => {
    if (!sending) {
      onClose();
      setError('');
      setSuccess('');
    }
  };

  // Format invoice details for preview
  const formatInvoiceDetails = () => {
    let invoiceText = message + '\n\n';
    invoiceText += `${'='.repeat(50)}\n`;
    invoiceText += `INVOICE PENGIRIMAN\n`;
    invoiceText += `${shopSettings?.name || 'Raka Shop'}\n`;
    invoiceText += `${'='.repeat(50)}\n\n`;

    invoiceText += `No. Invoice: ${invoiceNumber}\n`;
    invoiceText += `Tanggal: ${new Date().toLocaleDateString('id-ID')}\n`;
    invoiceText += `Pelanggan: ${customerData?.name || 'Pelanggan'}\n`;
    invoiceText += `Alamat: ${customerData?.address || deliveryData?.address || '-'}\n\n`;

    invoiceText += `Detail Pesanan:\n`;
    invoiceText += `${'-'.repeat(30)}\n`;

    if (cartItems && cartItems.length > 0) {
      cartItems.forEach(item => {
        // Handle different possible data structures
        let itemName, itemPrice, itemQuantity;

        if (item.product) {
          // Structure: { product: { name, price }, quantity }
          itemName = item.product.name || 'Unknown Item';
          itemPrice = item.product.price || 0;
          itemQuantity = item.quantity || 0;
        } else if (item.name) {
          // Structure: { name, price, quantity }
          itemName = item.name || 'Unknown Item';
          itemPrice = item.price || 0;
          itemQuantity = item.quantity || 0;
        } else {
          // Fallback
          itemName = 'Unknown Item';
          itemPrice = 0;
          itemQuantity = 0;
        }

        invoiceText += `${itemName}\n`;
        invoiceText += `   ${itemQuantity} x ${formatCurrency(itemPrice)} = ${formatCurrency(itemQuantity * itemPrice)}\n`;
      });
    } else {
      invoiceText += 'Tidak ada barang dalam pesanan\n';
    }

    invoiceText += `${'-'.repeat(30)}\n`;
    invoiceText += `Total: ${formatCurrency(total)}\n`;
    invoiceText += `Metode Pembayaran: ${deliveryData?.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Transfer'}\n\n`;

    invoiceText += `Alamat Pengiriman:\n`;
    invoiceText += `${customerData?.address || deliveryData?.address || '-'}\n\n`;

    invoiceText += `Catatan:\n`;
    invoiceText += `• Pesanan akan dikirim dalam 1-2 hari kerja\n`;
    invoiceText += `• Pembayaran COD: Bayar saat barang diterima\n`;
    invoiceText += `• Simpan invoice ini sebagai bukti pesanan\n\n`;

    invoiceText += `Terima kasih atas kepercayaan Anda!\n`;
    invoiceText += `${shopSettings?.name || 'Raka Shop'}`;

    return invoiceText;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Mail className="h-6 w-6 text-purple-600 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">
                Kirim Invoice via Email
              </h3>
            </div>
            <button
              onClick={handleClose}
              disabled={sending}
              className="text-gray-400 hover:text-gray-500 disabled:opacity-50"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Delivery Info */}
        <div className="px-6 py-4 bg-purple-50">
          <div className="text-sm text-purple-800">
            <div className="flex justify-between mb-1">
              <span>No. Invoice:</span>
              <span className="font-medium">{invoiceNumber}</span>
            </div>
            <div className="flex justify-between mb-1">
              <span>Total:</span>
              <span className="font-medium">{formatCurrency(total)}</span>
            </div>
            {customerData && (
              <div className="flex justify-between">
                <span>Pelanggan:</span>
                <span className="font-medium">{customerData.name}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Alamat Pengiriman:</span>
              <span className="font-medium text-right max-w-xs">{deliveryData?.address || '-'}</span>
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="p-6">
          <div className="space-y-4">
            {/* Email Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email Tujuan *
                {customerData?.email && (
                  <span className="text-xs text-gray-500 ml-2">
                    (Otomatis dari pelanggan)
                  </span>
                )}
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={handleEmailChange}
                  placeholder="contoh@email.com"
                  className={`w-full px-3 py-2 pr-10 border rounded-lg focus:ring-purple-500 focus:border-purple-500 ${
                    error ? 'border-red-300' : 'border-gray-300'
                  }`}
                />
                {customerData?.email && email === customerData.email && (
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                    <svg className="h-4 w-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
              </div>
              {customerData?.email && (
                <div className="mt-2 space-y-1">
                  <p className="text-xs text-green-600 flex items-center">
                    <svg className="h-3 w-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    Email terisi otomatis dari data pelanggan
                  </p>
                  {customerData.email !== email && (
                    <p className="text-xs text-orange-600">
                      Anda telah mengubah email dari: {customerData.email}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Subject Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Subject Email
              </label>
              <input
                type="text"
                value={subject}
                onChange={handleSubjectChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-purple-500 focus:border-purple-500"
              />
            </div>

            {/* Message Preview */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Preview Pesan
              </label>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 max-h-32 overflow-y-auto">
                <pre className="text-xs text-gray-600 whitespace-pre-wrap">
                  {formatReceiptDetails()}
                </pre>
              </div>
            </div>
          </div>

          {/* Messages */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              <p className="text-sm">{error}</p>
            </div>
          )}

          {success && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
              <p className="text-sm">{success}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex space-x-3 mt-6">
            <button
              type="button"
              onClick={handleClose}
              disabled={sending}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Batal
            </button>
            <button
              onClick={handleSendEmail}
              disabled={sending || !email.trim()}
              className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {sending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Mengirim...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Kirim Invoice
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};