import React, { useState, useEffect } from 'react';
import { Mail, Send, X, CheckCircle, AlertCircle } from 'lucide-react';
import { formatCurrency } from '../utils/format.js';
import { useShop } from '../contexts/ShopContext.jsx';

export const EmailReceiptModal = ({
  isOpen,
  onClose,
  transaction,
  customer,
  onSendEmail
}) => {
  const { settings: shopSettings } = useShop();

  // Get customer data from props or transaction
  const customerData = customer || transaction?.customer;

  // Debug logs (hanya jika ada customer data)
  if (customerData) {
    console.log('📧 EmailReceiptModal: customerData.name:', customerData.name);
    console.log('📧 EmailReceiptModal: customerData.email:', customerData.email);
  }

  const [email, setEmail] = useState(customerData?.email || '');
  const [subject, setSubject] = useState(`Struk Pembayaran - Pesanan Selesai`);
  const [message, setMessage] = useState(`Halo ${customerData?.name || 'Pelanggan'}!\n\nTerima kasih telah melakukan pemesanan di ${shopSettings?.name || 'Raka Shop'}.\n\nPesanan delivery Anda telah selesai. Berikut adalah struk pembayaran sebagai bukti transaksi:`);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Update email content when shop settings or customer data change
  useEffect(() => {
    if (shopSettings) {
      setSubject(`Struk Pembayaran - Pesanan Selesai`);
      setMessage(`Halo ${customerData?.name || 'Pelanggan'}!\n\nTerima kasih telah melakukan pemesanan di ${shopSettings.name || 'Raka Shop'}.\n\nPesanan delivery Anda telah selesai. Berikut adalah struk pembayaran sebagai bukti transaksi:`);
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

  if (!isOpen) return null;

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
      console.log('📧 Email modal: Mengirim email untuk pelanggan:', customerData?.name || 'Pelanggan');
      console.log('📧 Email modal: Email tujuan:', email);

      const result = await onSendEmail({
        to: email,
        subject: subject,
        message: message,
        transactionId: transaction.id,
        customerName: customerData?.name || 'Pelanggan'
      });

      console.log('📧 Email modal: received result:', result);
      console.log('📧 Email modal: result exists:', !!result);
      console.log('📧 Email modal: result.success:', result?.success);
      console.log('📧 Email modal: result.message:', result?.message);
      console.log('📧 Email modal: typeof result.success:', typeof result?.success);

      // Check if result exists and has success property
      if (result && result.success === true) {
        console.log('✅ Email modal received success result:', result);
        setError(''); // Clear any existing error
        setSuccess('Struk berhasil dikirim ke email!');
        setTimeout(() => {
          onClose();
          setEmail('');
          setSubject(`Struk Pembayaran - Pesanan Selesai`);
          setMessage(`Halo ${customerData?.name || 'Pelanggan'}!\n\nTerima kasih telah melakukan pemesanan di ${shopSettings?.name || 'Raka Shop'}.\n\nPesanan delivery Anda telah selesai. Berikut adalah struk pembayaran sebagai bukti transaksi:`);
          setSuccess('');
        }, 2000);
      } else if (result && result.success === false) {
        console.log('❌ Email modal received explicit error result:', result);
        setSuccess(''); // Clear any existing success
        setError(result?.message || 'Gagal mengirim email');
      } else if (!result) {
        console.log('❌ Email modal received no result');
        setSuccess(''); // Clear any existing success
        setError('Tidak ada response dari server');
      } else {
        console.log('❌ Email modal received unexpected result format:', result);
        setSuccess(''); // Clear any existing success
        setError(result?.message || 'Format response tidak valid');
      }
    } catch (error) {
      const errorMessage = error.message || 'Terjadi kesalahan saat mengirim email';
      setError(errorMessage);
      console.error('Error sending email:', error);
    } finally {
      setSending(false);
    }
  };

  const formatReceiptDetails = () => {
    // Handle different item structures (for delivery orders vs regular orders)
    const items = transaction.items.map(item => {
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

      return `${itemName} (${itemQuantity}x) - ${formatCurrency(itemQuantity * itemPrice)}`;
    }).join('\n');

    // Use invoiceNumber if available, otherwise use transaction id
    const transactionNumber = transaction.invoiceNumber || transaction.id || transaction._id;

    return `
${message}

No. ${transaction.invoiceNumber ? 'Invoice' : 'Transaksi'}: ${transactionNumber}
Tanggal: ${new Date(transaction.createdAt || transaction.date).toLocaleString('id-ID')}
Kasir: ${transaction.cashierName || 'N/A'}
Metode Pembayaran: ${transaction.paymentMethod}

${transaction.isDelivery ? 'Tipe: Pesanan Delivery' : 'Tipe: Pembelian Langsung'}

Detail Pembelian:
${items}

Subtotal: ${formatCurrency(transaction.items.reduce((sum, item) => {
  const itemPrice = item.product?.price || item.price || 0;
  const itemQuantity = item.quantity || 0;
  return sum + (itemQuantity * itemPrice);
}, 0))}
Total: ${formatCurrency(transaction.total)}

${customer ? `Pelanggan: ${customer.name}` : ''}
${transaction.deliveryAddress ? `Alamat Pengiriman: ${transaction.deliveryAddress}` : ''}

Terima kasih atas kepercayaan Anda!
${shopSettings?.name || 'Raka Shop'}
    `;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Mail className="h-6 w-6 text-blue-600 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">
                Kirim Struk via Email
              </h3>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-500"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Transaction Summary */}
        <div className="px-6 py-4 bg-gray-50">
          <div className="text-sm text-gray-600">
            <div className="flex justify-between mb-1">
              <span>No. {transaction.invoiceNumber ? 'Invoice' : 'Transaksi'}:</span>
              <span className="font-medium">{transaction.invoiceNumber || transaction.id || transaction._id}</span>
            </div>
            <div className="flex justify-between mb-1">
              <span>Total:</span>
              <span className="font-medium">{formatCurrency(transaction.total)}</span>
            </div>
            {transaction.isDelivery && (
              <div className="flex justify-between mb-1">
                <span>Tipe:</span>
                <span className="font-medium">Delivery</span>
              </div>
            )}
            {customerData && (
              <div className="flex justify-between">
                <span>Pelanggan:</span>
                <span className="font-medium">{customerData.name}</span>
              </div>
            )}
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
                  className={`w-full px-3 py-2 pr-10 border rounded-lg focus:ring-blue-500 focus:border-blue-500 ${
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
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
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

            {/* Error Message */}
            {error && (
              <div className="flex items-center text-red-600 text-sm">
                <AlertCircle className="h-4 w-4 mr-2" />
                {error}
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="flex items-center text-green-600 text-sm">
                <CheckCircle className="h-4 w-4 mr-2" />
                {success}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex space-x-3 mt-6">
            <button
              onClick={onClose}
              disabled={sending}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Batal
            </button>
            <button
              onClick={handleSendEmail}
              disabled={sending || !email.trim()}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {sending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Mengirim...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Kirim Email
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};