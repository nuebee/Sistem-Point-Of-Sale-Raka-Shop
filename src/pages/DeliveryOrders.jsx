import React, { useState, useEffect } from 'react';
import {
  Truck,
  MapPin,
  Clock,
  Phone,
  User,
  Package,
  DollarSign,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Filter,
  Search,
  Eye,
  FileText,
  Printer,
  Mail
} from 'lucide-react';
import { formatCurrency } from '../utils/format.js';
import { useToast } from '../components/Toast.jsx';
import { DeliveryReceipt } from '../components/DeliveryReceipt.jsx';
import { EmailReceiptModal } from '../components/EmailReceiptModal.jsx';

const API_URL = 'http://localhost:5000/api';

export const DeliveryOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(new Set());
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [orderForReceipt, setOrderForReceipt] = useState(null);
  const [showReceiptOptions, setShowReceiptOptions] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);

  const { success, error, warning, ToastContainer } = useToast();

  // Fetch delivery orders
  const fetchDeliveryOrders = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/dashboard/delivery-orders`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      const data = result.success ? result.data : result;
      setOrders(data);
    } catch (err) {
      console.error('Error fetching delivery orders:', err);
      error('Terjadi kesalahan saat memuat data pesanan delivery');
    } finally {
      setLoading(false);
    }
  };

  // Update delivery status
  const updateDeliveryStatus = async (orderId, newStatus) => {
    // Jika pesanan akan diselesaikan, tampilkan pilihan struk dulu
    if (newStatus === 'delivered') {
      const order = orders.find(o => o._id === orderId);
      if (order) {
        setOrderForReceipt(order);
        setShowReceiptOptions(true);
        return; // Stop here, akan dilanjutkan dari handleReceiptChoice
      }
    }

    try {
      setUpdatingStatus(prev => new Set([...prev, orderId]));
      
      const response = await fetch(`${API_URL}/transactions/${orderId}/delivery-status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const updatedOrder = await response.json();
      
      // Update the order in local state
      setOrders(prev => 
        prev.map(order => 
          order._id === orderId ? updatedOrder : order
        )
      );

      // Show success message
      const statusText = getStatusText(newStatus);
      success(`Pesanan berhasil diubah ke status: ${statusText}`, 'Status Diperbarui');
      
      // Refresh the list to get updated data
      if (newStatus === 'delivered' || newStatus === 'cancelled') {
        fetchDeliveryOrders();
      }
      
    } catch (err) {
      console.error('Error updating delivery status:', err);
      error('Terjadi kesalahan saat memperbarui status pesanan');
    } finally {
      setUpdatingStatus(prev => {
        const newSet = new Set(prev);
        newSet.delete(orderId);
        return newSet;
      });
    }
  };

  // Handle receipt choice after order completion
  const handleReceiptChoice = async (choice) => {
    if (!orderForReceipt) return;

    try {
      setUpdatingStatus(prev => new Set([...prev, orderForReceipt._id]));
      setShowReceiptOptions(false);

      // Update delivery status to delivered
      const response = await fetch(`${API_URL}/transactions/${orderForReceipt._id}/delivery-status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ status: 'delivered' })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const updatedOrder = await response.json();

      // Update the order in local state
      setOrders(prev =>
        prev.map(order =>
          order._id === orderForReceipt._id ? updatedOrder : order
        )
      );

      success('Pesanan berhasil diselesaikan', 'Transaksi Selesai');

      // Handle receipt choice
      if (choice === 'print') {
        // Implement print functionality
        await printReceipt(updatedOrder);
      } else if (choice === 'email') {
        // Implement email functionality
        setOrderForReceipt(updatedOrder);
        setShowEmailModal(true); // Show email modal
        return; // Don't reset orderForReceipt yet
      }

      // Refresh the list
      fetchDeliveryOrders();

    } catch (err) {
      console.error('Error confirming delivery:', err);
      error('Terjadi kesalahan saat menyelesaikan pesanan');
    } finally {
      setUpdatingStatus(prev => {
        const newSet = new Set(prev);
        if (orderForReceipt) {
          newSet.delete(orderForReceipt._id);
        }
        return newSet;
      });
      if (choice !== 'email') {
        setOrderForReceipt(null);
      }
    }
  };

  // Print receipt functionality
  const printReceipt = async (order) => {
    try {
      // Create a new window for printing
      const printWindow = window.open('', '_blank');

      // Generate receipt HTML
      const receiptHTML = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Struk Pembayaran - ${order.invoiceNumber || order._id}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 20px; }
            .invoice { font-size: 18px; font-weight: bold; margin-bottom: 10px; }
            .info { margin-bottom: 15px; }
            .items { margin: 20px 0; }
            .item { display: flex; justify-content: space-between; margin: 5px 0; }
            .total { font-weight: bold; border-top: 1px solid #000; padding-top: 10px; }
            .footer { margin-top: 20px; text-align: center; }
            @media print { body { margin: 10px; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>RAKA SHOP</h2>
            <p>Jl. Sudirman No. 123, Jakarta Pusat</p>
            <p>Telp: (021) 123-4567</p>
          </div>

          <div class="info">
            <p><strong>Invoice:</strong> ${order.invoiceNumber || 'N/A'}</p>
            <p><strong>Tanggal:</strong> ${new Date(order.createdAt).toLocaleDateString('id-ID')}</p>
            <p><strong>Kasir:</strong> ${order.cashierName}</p>
            ${order.customer ? `<p><strong>Customer:</strong> ${order.customer.name}</p>` : ''}
            ${order.isDelivery ? `<p><strong>Alamat:</strong> ${order.deliveryAddress}</p>` : ''}
          </div>

          <div class="items">
            <h3>Detail Pesanan:</h3>
            ${order.items.map(item => `
              <div class="item">
                <span>${item.product.name} x${item.quantity}</span>
                <span>${formatCurrency(item.price * item.quantity)}</span>
              </div>
            `).join('')}
          </div>

          <div class="total">
            <div class="item">
              <span><strong>Total:</strong></span>
              <span><strong>${formatCurrency(order.total)}</strong></span>
            </div>
            <p><strong>Metode Pembayaran:</strong> ${order.paymentMethod === 'cod' ? 'COD' : order.paymentMethod.toUpperCase()}</p>
          </div>

          <div class="footer">
            <p>Terima kasih atas kunjungan Anda!</p>
          </div>
        </body>
        </html>
      `;

      printWindow.document.write(receiptHTML);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
      printWindow.close();

      success('Struk berhasil dicetak', 'Cetak Struk');
    } catch (err) {
      console.error('Error printing receipt:', err);
      error('Gagal mencetak struk');
    }
  };

  // Close receipt options modal
  const closeReceiptOptions = () => {
    setShowReceiptOptions(false);
    setOrderForReceipt(null);
  };

  // Handle email sending
  const handleSendEmail = async (emailData) => {
    try {
      const response = await fetch(`${API_URL}/transactions/send-receipt-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          to: emailData.to,
          subject: emailData.subject,
          message: emailData.message,
          transactionId: orderForReceipt._id,
          customerName: orderForReceipt.customer?.name
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      success('Struk berhasil dikirim via email', 'Email Terkirim');
      setShowEmailModal(false);
      setOrderForReceipt(null);
      fetchDeliveryOrders(); // Refresh data

    } catch (err) {
      console.error('Error sending email:', err);
      error('Gagal mengirim email. Silakan coba lagi.');
    }
  };

  // Confirm delivery from receipt modal (khusus COD)
  const confirmDeliveryFromReceipt = async () => {
    if (!orderForReceipt) return;

    try {
      setUpdatingStatus(prev => new Set([...prev, orderForReceipt._id]));
      setShowReceiptModal(false);
      
      const response = await fetch(`${API_URL}/transactions/${orderForReceipt._id}/delivery-status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ status: 'delivered' })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const updatedOrder = await response.json();

      // Update the order in local state
      setOrders(prev =>
        prev.map(order =>
          order._id === orderForReceipt._id ? updatedOrder : order
        )
      );

      success('Pesanan COD berhasil diselesaikan dan dicatat ke laporan keuangan', 'Transaksi Selesai');

      // Refresh the list
      fetchDeliveryOrders();
      
    } catch (err) {
      console.error('Error confirming delivery:', err);
      error('Terjadi kesalahan saat menyelesaikan pesanan');
    } finally {
      setUpdatingStatus(prev => {
        const newSet = new Set(prev);
        if (orderForReceipt) {
          newSet.delete(orderForReceipt._id);
        }
        return newSet;
      });
      setOrderForReceipt(null);
    }
  };

  // Get status text in Indonesian
  const getStatusText = (status) => {
    const statusMap = {
      pending: 'Menunggu',
      confirmed: 'Dikonfirmasi',
      shipped: 'Dikirim',
      delivered: 'Terkirim',
      cancelled: 'Dibatalkan'
    };
    return statusMap[status] || status;
  };

  // Get status color classes
  const getStatusColor = (status) => {
    const colorMap = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-blue-100 text-blue-800',
      shipped: 'bg-purple-100 text-purple-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return colorMap[status] || 'bg-gray-100 text-gray-800';
  };

  // Filter and search orders
  const filteredOrders = orders.filter(order => {
    const matchesFilter = filter === 'all' || order.deliveryStatus === filter;
    const matchesSearch = !searchTerm || 
      order.customer?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.deliveryAddress?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesFilter && matchesSearch;
  });

  // Show order detail modal
  const showOrderDetail = (order) => {
    setSelectedOrder(order);
    setShowDetailModal(true);
  };

  // Close receipt modal
  const closeReceiptModal = () => {
    setShowReceiptModal(false);
    setOrderForReceipt(null);
  };

  useEffect(() => {
    fetchDeliveryOrders();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <>
      <ToastContainer />
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pesanan Delivery</h1>
          <p className="text-gray-600">Kelola semua pesanan delivery Anda</p>
        </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {['all', 'pending', 'confirmed', 'shipped', 'delivered'].map(status => {
          const count = status === 'all' ? orders.length : orders.filter(o => o.deliveryStatus === status).length;
          const isActive = filter === status;
          
          return (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`p-4 rounded-xl text-left transition-colors ${
                isActive 
                  ? 'bg-blue-50 border-2 border-blue-200' 
                  : 'bg-white border border-gray-200 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">
                    {status === 'all' ? 'Semua' : getStatusText(status)}
                  </p>
                  <p className={`text-2xl font-bold ${isActive ? 'text-blue-600' : 'text-gray-900'}`}>
                    {count}
                  </p>
                </div>
                <Truck className={`h-6 w-6 ${isActive ? 'text-blue-600' : 'text-gray-400'}`} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Search and Filter */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Cari berdasarkan nama customer atau alamat..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            onClick={fetchDeliveryOrders}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Orders List */}
      <div className="bg-white rounded-xl shadow-sm">
        {filteredOrders.length === 0 ? (
          <div className="p-12 text-center">
            <Truck className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Tidak ada pesanan delivery</h3>
            <p className="text-gray-600">
              {searchTerm || filter !== 'all' 
                ? 'Tidak ditemukan pesanan yang sesuai dengan filter atau pencarian Anda'
                : 'Belum ada pesanan delivery yang dibuat'
              }
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredOrders.map(order => (
              <div key={order._id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    {/* Customer Info */}
                    <div className="flex items-center gap-4 mb-3">
                      <div className="flex items-center">
                        <User className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="font-semibold text-gray-900">
                          {order.customer?.name || 'Customer tidak tersedia'}
                        </span>
                      </div>
                      {order.invoiceNumber && (
                        <div className="flex items-center">
                          <span className="text-sm font-mono bg-blue-100 text-blue-800 px-2 py-1 rounded">
                            {order.invoiceNumber}
                          </span>
                        </div>
                      )}
                      <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(order.deliveryStatus)}`}>
                        {getStatusText(order.deliveryStatus)}
                      </span>
                    </div>

                    {/* Order Details */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                      <div className="flex items-center">
                        <MapPin className="h-3 w-3 mr-1" />
                        <span className="truncate">{order.deliveryAddress}</span>
                      </div>
                      <div className="flex items-center">
                        <Clock className="h-3 w-3 mr-1" />
                        <span>{new Date(order.createdAt).toLocaleDateString('id-ID')} - {new Date(order.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div className="flex items-center">
                        <Package className="h-3 w-3 mr-1" />
                        <span>{order.items?.length} item(s) - {order.paymentMethod === 'cod' ? 'COD' : 'Bayar di Kasir'}</span>
                      </div>
                    </div>

                    {/* Customer Contact */}
                    {order.customer?.phone && (
                      <div className="mt-2 flex items-center text-sm text-gray-600">
                        <Phone className="h-3 w-3 mr-1" />
                        <span>{order.customer.phone}</span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col items-end gap-3">
                    <div className="flex items-center text-lg font-semibold text-blue-600">
                      <DollarSign className="h-4 w-4 mr-1" />
                      {formatCurrency(order.total)}
                    </div>
                    
                    <div className="flex gap-2">
                      {/* View Detail Button */}
                      <button
                        onClick={() => showOrderDetail(order)}
                        className="flex items-center px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        Detail
                      </button>

                      {/* Status Action Buttons */}
                      {order.deliveryStatus === 'pending' && (
                        <>
                          <button
                            onClick={() => updateDeliveryStatus(order._id, 'confirmed')}
                            disabled={updatingStatus.has(order._id)}
                            className="flex items-center px-3 py-2 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors disabled:opacity-50"
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Konfirmasi
                          </button>
                          <button
                            onClick={() => updateDeliveryStatus(order._id, 'cancelled')}
                            disabled={updatingStatus.has(order._id)}
                            className="flex items-center px-3 py-2 text-sm bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors disabled:opacity-50"
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Batal
                          </button>
                        </>
                      )}

                      {order.deliveryStatus === 'confirmed' && (
                        <button
                          onClick={() => updateDeliveryStatus(order._id, 'shipped')}
                          disabled={updatingStatus.has(order._id)}
                          className="flex items-center px-3 py-2 text-sm bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors disabled:opacity-50"
                        >
                          <Truck className="h-4 w-4 mr-1" />
                          Kirim
                        </button>
                      )}

                      {order.deliveryStatus === 'shipped' && (
                        <button
                          onClick={() => updateDeliveryStatus(order._id, 'delivered')}
                          disabled={updatingStatus.has(order._id)}
                          className="flex items-center px-3 py-2 text-sm bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors disabled:opacity-50"
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Selesaikan
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      {showDetailModal && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-900">Detail Pesanan</h3>
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XCircle className="h-6 w-6" />
                </button>
              </div>

              {/* Order Info */}
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Customer</label>
                    <p className="text-gray-900">{selectedOrder.customer?.name || 'Tidak tersedia'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Status</label>
                    <span className={`inline-block px-2 py-1 text-xs rounded-full ${getStatusColor(selectedOrder.deliveryStatus)}`}>
                      {getStatusText(selectedOrder.deliveryStatus)}
                    </span>
                  </div>
                </div>

                {/* Invoice Number */}
                {selectedOrder.invoiceNumber && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 flex items-center">
                      <FileText className="h-4 w-4 mr-1" />
                      Nomor Invoice
                    </label>
                    <p className="text-lg font-mono font-semibold text-blue-600">{selectedOrder.invoiceNumber}</p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700">Alamat Pengiriman</label>
                  <p className="text-gray-900">{selectedOrder.deliveryAddress}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Tanggal Pemesanan</label>
                    <p className="text-gray-900">
                      {new Date(selectedOrder.createdAt).toLocaleDateString('id-ID', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Metode Pembayaran</label>
                    <p className="text-gray-900">{selectedOrder.paymentMethod === 'cod' ? 'COD' : 'Bayar di Kasir'}</p>
                  </div>
                </div>

                {/* Items */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Item Pesanan</label>
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left">Produk</th>
                          <th className="px-4 py-2 text-center">Qty</th>
                          <th className="px-4 py-2 text-right">Harga</th>
                          <th className="px-4 py-2 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {selectedOrder.items.map((item, index) => (
                          <tr key={index}>
                            <td className="px-4 py-2">{item.product?.name || 'Produk tidak tersedia'}</td>
                            <td className="px-4 py-2 text-center">{item.quantity}</td>
                            <td className="px-4 py-2 text-right">{formatCurrency(item.price)}</td>
                            <td className="px-4 py-2 text-right font-semibold">
                              {formatCurrency(item.price * item.quantity)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-gray-50">
                        <tr>
                          <td colSpan="3" className="px-4 py-2 font-semibold text-right">Total:</td>
                          <td className="px-4 py-2 text-right font-bold text-blue-600">
                            {formatCurrency(selectedOrder.total)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>

                {/* Contact Info */}
                {selectedOrder.customer?.phone && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Kontak Customer</label>
                    <div className="flex items-center text-gray-900">
                      <Phone className="h-4 w-4 mr-2" />
                      {selectedOrder.customer.phone}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Options Modal */}
      {showReceiptOptions && orderForReceipt && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <div className="text-center mb-6">
              <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                Pesanan Selesai!
              </h3>
              <p className="text-gray-600">
                Pesanan untuk {orderForReceipt.customer?.name || 'Customer'} telah berhasil diselesaikan.
              </p>
              {orderForReceipt.invoiceNumber && (
                <p className="text-sm text-blue-600 font-mono mt-2">
                  Invoice: {orderForReceipt.invoiceNumber}
                </p>
              )}
            </div>

            <div className="space-y-3">
              <button
                onClick={() => handleReceiptChoice('print')}
                className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Printer className="h-5 w-5" />
                <span className="font-medium">Cetak Struk Pembayaran</span>
              </button>

              <button
                onClick={() => handleReceiptChoice('email')}
                className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <Mail className="h-5 w-5" />
                <span className="font-medium">Kirim Struk via Email</span>
              </button>

              <button
                onClick={closeReceiptOptions}
                className="w-full px-4 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Lewati
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delivery Receipt Modal for COD */}
      <DeliveryReceipt
        order={orderForReceipt}
        isVisible={showReceiptModal}
        onClose={closeReceiptModal}
        onConfirm={confirmDeliveryFromReceipt}
      />

      {/* Email Receipt Modal */}
      {showEmailModal && orderForReceipt && (
        <EmailReceiptModal
          isOpen={showEmailModal}
          onClose={() => setShowEmailModal(false)}
          transaction={orderForReceipt}
          customer={orderForReceipt.customer}
          onSendEmail={handleSendEmail}
        />
      )}
      </div>
    </>
  );
};
