import React, { useState } from 'react';
import { formatCurrency } from '../utils/format.js';
import { useShop } from '../contexts/ShopContext.jsx';
import { EmailDeliveryInvoiceModal } from './EmailDeliveryInvoiceModal.jsx';
import { sendReceiptEmail } from '../services/emailService.js';

// Error boundary component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('📄 DeliveryInvoice Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 text-center">
          <p className="text-red-600">Error rendering invoice:</p>
          <p className="text-sm text-gray-600">{this.state.error?.message}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export const DeliveryInvoice = ({ deliveryData, cartItems, total, onProcessDelivery, onBack }) => {
  const { settings: shopSettings } = useShop();
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [notification, setNotification] = useState({ show: false, type: 'success', message: '' });
  const generateInvoiceNumber = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const time = String(now.getHours()).padStart(2, '0') + String(now.getMinutes()).padStart(2, '0');
    return `INV-${year}${month}${day}-${time}`;
  };

  const handlePrintInvoice = () => {
    window.print();
  };

  const handleSendEmail = () => {
    setShowEmailModal(true);
  };

  const handleSendInvoiceEmail = async (emailData) => {
    try {
      console.log('📧 Sending delivery invoice email with data:', emailData);
      console.log('📧 Delivery data available:', {
        customer: deliveryData.customer,
        customerAddress: deliveryData.customer?.address,
        deliveryAddress: deliveryData.address,
        cartItemsCount: cartItems.length,
        total: total,
        paymentMethod: deliveryData.paymentMethod
      });
      console.log('📧 Full deliveryData structure:', deliveryData);

      // Create a mock transaction-like object for the email service
      const invoiceTransaction = {
        id: generateInvoiceNumber(),
        createdAt: new Date(),
        items: cartItems.map(item => ({
          product: { name: item.name, price: item.price },
          quantity: item.quantity
        })),
        total: total,
        paymentMethod: deliveryData.paymentMethod,
        cashierName: deliveryData.cashirName || 'Kasir'
      };

      // Create detailed message with all invoice data
      const detailedMessage = `${emailData.message}

${'='.repeat(50)}
INVOICE PENGIRIMAN
${shopSettings?.name || 'Raka Shop'}
${'='.repeat(50)}

No. Invoice: ${generateInvoiceNumber()}
Tanggal: ${new Date().toLocaleDateString('id-ID')}
Pelanggan: ${deliveryData.customer?.name || 'Pelanggan'}
Alamat: ${deliveryData.customer?.address || deliveryData.address || '-'}

Detail Pesanan:
${'-'.repeat(30)}
${cartItems.map(item =>
  `${item.name}\n   ${item.quantity} x ${formatCurrency(item.price)} = ${formatCurrency(item.quantity * item.price)}`
).join('\n')}

${'-'.repeat(30)}
Total: ${formatCurrency(total)}
Metode Pembayaran: ${deliveryData.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Transfer Bank'}

Alamat Pengiriman:
${deliveryData.customer?.address || deliveryData.address || '-'}

Catatan:
• Pesanan akan dikirim dalam 1-2 hari kerja
• Pembayaran COD: Bayar saat barang diterima
• Simpan invoice ini sebagai bukti pesanan

Terima kasih atas kepercayaan Anda!
${shopSettings?.name || 'Raka Shop'}`;

      console.log('📧 Created detailed message with items:', cartItems.length, 'items');
      console.log('📧 Detailed message preview:', detailedMessage.substring(0, 200) + '...');

      const deliveryInfo = {
        invoiceNumber: generateInvoiceNumber(),
        customer: deliveryData.customer,
        address: deliveryData.customer?.address || deliveryData.address || 'Alamat tidak tersedia',
        cartItems: cartItems,
        total: total,
        paymentMethod: deliveryData.paymentMethod
      };

      console.log('📧 Sending deliveryInfo:', deliveryInfo);
      console.log('📧 DeliveryInvoice - cartItems structure:', cartItems);
      if (cartItems && cartItems.length > 0) {
        console.log('📧 DeliveryInvoice - first item:', cartItems[0]);
      }

      const result = await sendReceiptEmail({
        ...emailData,
        transactionId: 'delivery-invoice', // Use special ID for delivery invoices
        subject: emailData.subject,
        message: detailedMessage,
        // Include delivery data for backend processing
        deliveryInfo: deliveryInfo
      });

      if (result && result.success === true) {
        setNotification({
          show: true,
          type: 'success',
          message: 'Invoice pengiriman berhasil dikirim ke email!'
        });
      } else {
        setNotification({
          show: true,
          type: 'error',
          message: result?.message || 'Gagal mengirim invoice ke email'
        });
      }

      // Hide notification after 3 seconds
      setTimeout(() => {
        setNotification({ show: false, type: 'success', message: '' });
      }, 3000);

      return result;

    } catch (error) {
      console.error('❌ Error sending delivery invoice email:', error);
      setNotification({
        show: true,
        type: 'error',
        message: error.message || 'Terjadi kesalahan saat mengirim invoice ke email'
      });

      setTimeout(() => {
        setNotification({ show: false, type: 'error', message: '' });
      }, 3000);

      return {
        success: false,
        message: error.message || 'Terjadi kesalahan saat mengirim invoice ke email'
      };
    }
  };

  // Debug log
  console.log('📄 DeliveryInvoice - deliveryData:', deliveryData);
  console.log('📄 DeliveryInvoice - cartItems:', cartItems);
  console.log('📄 DeliveryInvoice - total:', total);

  // Check if deliveryData exists
  if (!deliveryData) {
    return (
      <div className="p-6 text-center">
        <p className="text-red-600">Error: Delivery data not found</p>
      </div>
    );
  }

  // Check if cartItems exists and has items
  if (!cartItems || cartItems.length === 0) {
    return (
      <div className="p-6 text-center">
        <p className="text-red-600">Error: No cart items found</p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="max-w-2xl mx-auto bg-white">
      {/* Invoice Header */}
      <div className="bg-blue-600 text-white p-6 print:bg-blue-600">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold">{shopSettings?.name || 'Raka Shop'} POS</h1>
            <p className="text-blue-100 mt-1">Invoice Pengiriman</p>
          </div>
          <div className="text-right">
            <div className="text-sm text-blue-100">No. Invoice</div>
            <div className="bg-white text-blue-600 px-3 py-1 rounded font-semibold text-sm">
              {generateInvoiceNumber()}
            </div>
          </div>
        </div>
      </div>

      {/* Customer & Delivery Info */}
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Customer Info */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
              <span className="text-blue-600 mr-2">👤</span>
              Informasi Pelanggan
            </h3>
            <div className="bg-gray-50 p-4 rounded-lg space-y-2">
              <div>
                <span className="text-sm text-gray-600">Nama:</span>
                <p className="font-medium">{deliveryData?.customer?.name || 'Tidak tersedia'}</p>
              </div>
              <div>
                <span className="text-sm text-gray-600">Email:</span>
                <p className="font-medium">{deliveryData?.customer?.email || 'Tidak tersedia'}</p>
              </div>
              <div>
                <span className="text-sm text-gray-600">Telepon:</span>
                <p className="font-medium">{deliveryData?.customer?.phone || 'Tidak tersedia'}</p>
              </div>
              <div>
                <span className="text-sm text-gray-600">Metode Bayar:</span>
                <p className="font-medium">{
                  deliveryData?.paymentMethod === 'cod' ? 'Cash on Delivery (COD)' :
                  deliveryData?.paymentMethod === 'cash' ? 'Tunai' :
                  deliveryData?.paymentMethod === 'card' ? 'Kartu' : 'Digital Wallet'
                }</p>
              </div>
            </div>
          </div>

          {/* Delivery Address */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
              <span className="text-green-600 mr-2">📍</span>
              Alamat Pengiriman
            </h3>
            <div className="bg-green-50 p-4 rounded-lg">
              <p className="text-gray-800">{deliveryData?.customer?.address || deliveryData?.address || 'Alamat tidak tersedia'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Order Items */}
      <div className="px-6">
        <div className="border-t border-gray-200">
          <h3 className="font-semibold text-gray-900 py-4 flex items-center">
            <span className="text-purple-600 mr-2">📋</span>
            Detail Pesanan
          </h3>
          
          <div className="bg-gray-50 rounded-lg overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-100">
                  <th className="text-left py-3 px-4 font-semibold text-gray-900">Produk</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-900 w-16">Qty</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-900 w-24">Harga</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-900 w-28">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {cartItems.map((item, index) => {
                  // Safety check for item structure
                  const productName = item?.product?.name || item?.name || 'Unknown Product';
                  const productPrice = item?.product?.price || item?.price || 0;
                  const quantity = item?.quantity || 0;

                  console.log(`📄 Item ${index}:`, {
                    item,
                    productName,
                    productPrice,
                    quantity
                  });

                  return (
                    <tr key={index} className="border-t border-gray-200">
                      <td className="py-3 px-4 text-gray-900">{productName}</td>
                      <td className="py-3 px-4 text-center text-gray-600">{quantity}</td>
                      <td className="py-3 px-4 text-right text-gray-600">{formatCurrency(productPrice)}</td>
                      <td className="py-3 px-4 text-right font-medium text-gray-900">
                        {formatCurrency(quantity * productPrice)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Total Section */}
      <div className="px-6 py-6">
        <div className="flex justify-end">
          <div className="w-80">
            <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Subtotal:</span>
                <span className="font-medium text-gray-900">{formatCurrency(total)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Ongkos Kirim:</span>
                <span className="font-medium text-gray-900">Gratis</span>
              </div>
              <div className="border-t border-gray-200 pt-3">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold text-gray-900">Total Pesanan:</span>
                  <span className="text-lg font-bold text-blue-600">{formatCurrency(total)}</span>
                </div>
              </div>
              
              {/* Payment Method Info */}
              <div className="bg-orange-50 border border-orange-200 rounded p-3 mt-4">
                <div className="flex items-center text-orange-800">
                  <span className="mr-2">🚚</span>
                  <span className="font-medium text-sm">
                    {deliveryData.paymentMethod === 'cod' 
                      ? 'Pembayaran: Cash on Delivery (COD)'
                      : 'Pembayaran: Sudah dibayar di kasir'
                    }
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="px-6 pb-6 print:hidden">
        <div className="flex space-x-3">
          <button
            onClick={onBack}
            className="flex-1 bg-gray-300 text-gray-700 py-3 rounded-lg hover:bg-gray-400 transition-colors font-medium"
          >
            Kembali
          </button>
          <button
            onClick={handlePrintInvoice}
            className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            Print Invoice
          </button>
          <button
            onClick={handleSendEmail}
            className="flex-1 bg-purple-600 text-white py-3 rounded-lg hover:bg-purple-700 transition-colors font-medium flex items-center justify-center"
          >
            <span className="mr-2">📧</span>
            Kirim Invoice
          </button>
          <button
            onClick={onProcessDelivery}
            className="flex-2 bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-colors font-medium flex items-center justify-center"
          >
            <span className="mr-2">🚚</span>
            Proses Pengiriman
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 print:bg-white">
        <div className="text-center text-gray-600 text-sm space-y-1">
          <p className="font-medium">Terima kasih telah berbelanja di {shopSettings?.name || 'Raka Shop'}!</p>
          <p>Invoice ini merupakan bukti pesanan pengiriman yang sah</p>
          <p className="text-xs">Barang akan dikirim ke alamat yang tertera di atas</p>
          
          <div className="hidden print:block text-xs text-gray-500 mt-4 border-t pt-2">
            <p>Printed on: {new Date().toLocaleDateString('id-ID')} at {new Date().toLocaleTimeString('id-ID')}</p>
            <p>Generated by {shopSettings?.name || 'Raka Shop'} POS System</p>
          </div>
        </div>
      </div>

      {/* Notification */}
      {notification.show && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg transition-all transform ${
          notification.type === 'success'
            ? 'bg-green-500 text-white'
            : 'bg-red-500 text-white'
        }`}>
          <div className="flex items-center">
            <span className="mr-2">
              {notification.type === 'success' ? '✅' : '❌'}
            </span>
            {notification.message}
          </div>
        </div>
      )}

      {/* Email Invoice Modal */}
      <EmailDeliveryInvoiceModal
        isOpen={showEmailModal}
        onClose={() => setShowEmailModal(false)}
        deliveryData={deliveryData}
        cartItems={cartItems}
        total={total}
        invoiceNumber={generateInvoiceNumber()}
        onSendEmail={handleSendInvoiceEmail}
      />
      </div>
    </ErrorBoundary>
  );
};
