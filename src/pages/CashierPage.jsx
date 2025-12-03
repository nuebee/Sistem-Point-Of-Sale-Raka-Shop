import React, { useState, useMemo } from 'react';
import { Search, ShoppingCart, Trash2, Plus, Minus, CreditCard, Banknote, Smartphone, User, LogOut, UserPlus, Percent, Truck, Building } from 'lucide-react';
import { useProducts } from '../contexts/ProductContext.jsx';
import { useCart } from '../contexts/CartContext.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useCustomers } from '../contexts/CustomerContext.jsx';
import { useShop } from '../contexts/ShopContext.jsx';
import { useNavigate } from 'react-router-dom';
import { formatCurrency } from '../utils/format.js';
import { processTransactionApi } from '../services/mockApi';
import { Modal } from '../components/Modal.jsx';
import { Receipt } from '../components/Receipt.jsx';
import { Notification } from '../components/Notification.jsx';
import { DeliveryModal } from '../components/DeliveryModal.jsx';
import { DeliveryInvoice } from '../components/DeliveryInvoice.jsx';
import { AddCustomerModal } from '../components/AddCustomerModal.jsx';
import { EmailReceiptModal } from '../components/EmailReceiptModal.jsx';
import { sendReceiptEmail } from '../services/emailService.js';

export const CashierPage = () => {
  const { products, categories, loading } = useProducts();
  const { items, addItem, updateQuantity, removeItem, clearCart, total } = useCart();
  const { customers } = useCustomers(); // Get customers from context
  const { user, logout } = useAuth();
  const { settings: shopSettings } = useShop();
  const navigate = useNavigate();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [customerSearchTerm, setCustomerSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showEmailReceiptModal, setShowEmailReceiptModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [showDeliveryInvoice, setShowDeliveryInvoice] = useState(false);
  const [deliveryData, setDeliveryData] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [processing, setProcessing] = useState(false);
  const [lastTransaction, setLastTransaction] = useState(null);
  const [notification, setNotification] = useState({ show: false, type: 'success', message: '' });
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showDeliveryReceiptModal, setShowDeliveryReceiptModal] = useState(false);
  const [deliveryTransactionData, setDeliveryTransactionData] = useState(null);

  const [isDeliveryOrder, setIsDeliveryOrder] = useState(false);

  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = !selectedCategory || product.category === selectedCategory;
      const isActive = product.isActive;
      return matchesSearch && matchesCategory && isActive;
    });
  }, [products, searchTerm, selectedCategory]);

  const lowStockProducts = useMemo(() => {
    return products.filter(product => product.stock <= 10 && product.isActive);
  }, [products]);

  const handleAddToCart = (product) => {
    if (product.stock <= 0) {
      setNotification({
        show: true,
        type: 'error',
        message: 'Stok produk habis!'
      });
      return;
    }
    
    const cartItem = items.find(item => item.product.id === product.id);
    if (cartItem && cartItem.quantity >= product.stock) {
      setNotification({
        show: true,
        type: 'warning',
        message: 'Stok tidak mencukupi!'
      });
      return;
    }
    
    addItem(product);
  };

  const handleDeliveryCustomerSelect = (deliveryOrderData) => {
    console.log('🚚 handleDeliveryCustomerSelect received:', deliveryOrderData);
    setSelectedCustomer(deliveryOrderData.customer);
    setIsDeliveryOrder(true);
    setPaymentMethod(deliveryOrderData.paymentMethod);
    setDeliveryData(deliveryOrderData);
    setShowDeliveryModal(false);
    
    if (deliveryOrderData.processNow) {
      // If it's immediate payment (not COD), process delivery transaction directly
      // Use setTimeout to ensure all states are updated before processing
      console.log('Scheduling delivery transaction with data:', deliveryOrderData);
      setTimeout(() => {
        handleProcessDeliveryTransactionWithData(deliveryOrderData);
      }, 200); // Increased timeout to handle race condition
    } else {
      // If it's COD, show delivery invoice first
      setShowDeliveryInvoice(true);
    }
  };

  const handleDeliveryInvoiceBack = () => {
    setShowDeliveryInvoice(false);
    setShowDeliveryModal(true);
  };

  const handleProcessDelivery = async () => {
    setShowDeliveryInvoice(false);
    await handleProcessDeliveryTransaction();

    // Show receipt modal only for immediate payment methods (cash, card, digital), not COD
    if (deliveryData && deliveryData.paymentMethod !== 'cod') {
      setShowDeliveryReceiptModal(true);
    }
  };

  const handleCustomerAdded = (newCustomer) => {
    // Validate that newCustomer exists and has required properties
    if (!newCustomer || !newCustomer.name) {
      console.error('Invalid customer data received:', newCustomer);
      setNotification({
        show: true,
        type: 'success',
        message: 'Pelanggan berhasil ditambahkan!'
      });
      return;
    }

    // Show success notification
    setNotification({
      show: true,
      type: 'success',
      message: `Pelanggan ${newCustomer.name} berhasil ditambahkan!`
    });
    
    // The customer is already added to the context by the AddCustomerModal
    // No need to reload the page - the useCustomers hook will automatically update
  };

  const handleProcessDeliveryTransactionWithData = async (deliveryOrderData) => {
    if (items.length === 0) return;

    console.log('Processing delivery transaction with data:', deliveryOrderData);
    setProcessing(true);
    try {
      const transactionData = {
        items,
        total,
        paymentMethod: deliveryOrderData.paymentMethod, // Use payment method from data directly
        cashierName: user.name, // Backend expects cashierName, not cashierId
        isDelivery: true, // This function is specifically for delivery orders
        deliveryAddress: deliveryOrderData.customer ? deliveryOrderData.customer.address : 'Alamat tidak tersedia'
      };
      
      // Validate required fields before sending
      if (!transactionData.deliveryAddress || 
          transactionData.deliveryAddress === 'Alamat tidak tersedia' ||
          transactionData.deliveryAddress.trim() === '') {
        throw new Error('Alamat pengiriman diperlukan untuk pesanan delivery. Pastikan customer memiliki alamat yang valid.');
      }
      
      if (!deliveryOrderData.customer) {
        throw new Error('Customer diperlukan untuk pesanan delivery');
      }
      
      // Include customer if selected
      if (deliveryOrderData.customer) {
        transactionData.customer = deliveryOrderData.customer.id;
        console.log('📦 Processing immediate delivery transaction with customer:', {
          customerId: deliveryOrderData.customer.id,
          customerName: deliveryOrderData.customer.name,
          transactionTotal: total
        });
      }

      console.log('Sending delivery transaction data to API:', transactionData);

      const transaction = await processTransactionApi(transactionData);
      
      console.log('Delivery transaction response:', transaction);
      
      setLastTransaction(transaction);

      // Create delivery transaction data for receipt display (only for immediate payment)
      const deliveryTransaction = {
        ...transaction,
        customer: deliveryOrderData.customer,
        deliveryAddress: deliveryOrderData.customer ? deliveryOrderData.customer.address : 'Alamat tidak tersedia',
        isDelivery: true,
        paymentMethod: deliveryOrderData.paymentMethod
      };
      setDeliveryTransactionData(deliveryTransaction);

      clearCart();
      // Don't clear selectedCustomer yet - needed for receipt display
      // setSelectedCustomer(null); // Clear selected customer after successful transaction

      setIsDeliveryOrder(false); // Reset delivery state
      setDeliveryData(null); // Reset delivery data
      setShowDeliveryInvoice(false); // Reset delivery invoice

      // Show receipt only for immediate payment methods
      if (deliveryOrderData.paymentMethod !== 'cod') {
        setShowDeliveryReceiptModal(true);
      }

      setNotification({
        show: true,
        type: 'success',
        message: deliveryOrderData.paymentMethod === 'cod'
          ? 'Pesanan delivery COD berhasil dibuat!'
          : 'Pesanan delivery berhasil dibayar dan diproses!'
      });
    } catch (error) {
      console.error('Error processing delivery transaction:', error);
      let errorMessage = 'Gagal memproses pesanan delivery';
      
      if (error.message) {
        if (error.message.includes('Alamat pengiriman') || 
            error.message.includes('Customer diperlukan') ||
            error.message.includes('Items are required') ||
            error.message.includes('Valid total is required')) {
          errorMessage = error.message;
        } else if (error.message.includes('network') || error.message.includes('fetch')) {
          errorMessage = 'Gagal terhubung ke server. Periksa koneksi internet Anda.';
        }
      }
      
      setNotification({
        show: true,
        type: 'error',
        message: errorMessage
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleProcessDeliveryTransaction = async () => {
    if (items.length === 0) return;

    console.log('Processing delivery transaction...');
    setProcessing(true);
    try {

      
      const transactionData = {
        items,
        total, // Use the discounted total
        paymentMethod: paymentMethod, // Use selected payment method
        cashierName: user.name, // Backend expects cashierName
        isDelivery: true, // This function is specifically for delivery orders
        deliveryAddress: selectedCustomer ? selectedCustomer.address : null
      };
      
      console.log('Delivery transaction data:', transactionData);

      // Include customer if selected
      if (selectedCustomer) {
        transactionData.customer = selectedCustomer.id;
        console.log('🚚 Processing delivery transaction with customer:', {
          customerId: selectedCustomer.id,
          customerName: selectedCustomer.name,
          transactionTotal: total
        });
      } else {
        console.log('🚚 Processing delivery transaction without customer');
      }

      const transaction = await processTransactionApi(transactionData);

      setLastTransaction(transaction);

      // Create delivery transaction data for receipt display
      const deliveryTransaction = {
        ...transaction,
        customer: selectedCustomer,
        deliveryAddress: selectedCustomer ? selectedCustomer.address : 'Alamat tidak tersedia',
        isDelivery: true,
        paymentMethod: paymentMethod
      };
      setDeliveryTransactionData(deliveryTransaction);

      clearCart();
      // Don't clear selectedCustomer yet - needed for receipt display
      // setSelectedCustomer(null); // Clear selected customer after successful transaction

      setIsDeliveryOrder(false); // Reset delivery state
      setShowDeliveryInvoice(false); // Reset delivery invoice

      setNotification({
        show: true,
        type: 'success',
        message: 'Pesanan delivery berhasil diproses!'
      });
    } catch (error) {
      console.error('Error processing delivery transaction:', error);
      let errorMessage = 'Gagal memproses pesanan delivery';
      
      if (error.message) {
        if (error.message.includes('Alamat pengiriman') || 
            error.message.includes('Customer diperlukan') ||
            error.message.includes('Items are required') ||
            error.message.includes('Valid total is required')) {
          errorMessage = error.message;
        } else if (error.message.includes('network') || error.message.includes('fetch')) {
          errorMessage = 'Gagal terhubung ke server. Periksa koneksi internet Anda.';
        }
      }
      
      setNotification({
        show: true,
        type: 'error',
        message: errorMessage
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleProcessTransaction = async () => {
    if (items.length === 0) return;

    console.log('Processing regular transaction, isDeliveryOrder:', isDeliveryOrder);
    setProcessing(true);
    try {

      
      const transactionData = {
        items,
        total, // Use the discounted total
        paymentMethod: paymentMethod, // Use the payment method from modal (COD or immediate payment)
        cashierName: user.name, // Backend expects cashierName
        isDelivery: isDeliveryOrder,
        deliveryAddress: isDeliveryOrder && selectedCustomer ? selectedCustomer.address : null
      };
      
      console.log('Regular transaction data:', transactionData);

      // Include customer if selected
      if (selectedCustomer) {
        transactionData.customer = selectedCustomer.id;
        console.log('💳 Processing regular transaction with customer:', {
          customerId: selectedCustomer.id,
          customerName: selectedCustomer.name,
          transactionTotal: total
        });
      } else {
        console.log('💳 Processing regular transaction without customer');
      }

      const transaction = await processTransactionApi(transactionData);
      
      setLastTransaction(transaction);
      setShowPaymentModal(false);
      
      // Only show receipt modal for non-delivery transactions
      if (!isDeliveryOrder) {
        setShowReceiptModal(true);
      }
      
      clearCart();
      setSelectedCustomer(null); // Clear selected customer after successful transaction

      setIsDeliveryOrder(false); // Reset delivery state
      setDeliveryData(null); // Reset delivery data
      setShowDeliveryInvoice(false); // Reset delivery invoice
      
      setNotification({
        show: true,
        type: 'success',
        message: isDeliveryOrder ? 'Pesanan delivery berhasil diproses!' : 'Transaksi berhasil diproses!'
      });
    } catch (error) {
      setNotification({
        show: true,
        type: 'error',
        message: 'Gagal memproses transaksi!'
      });
    }
    setProcessing(false);
  };

  const handleSelectCustomer = (customer) => {
    setSelectedCustomer(customer);
    setShowCustomerModal(false);
  };

  const handleRemoveCustomer = () => {
    setSelectedCustomer(null);
  };

  const handleSendEmail = () => {
    if (lastTransaction) {
      setShowReceiptModal(false);
      setShowEmailReceiptModal(true);
    }
  };

  const handleSendReceiptEmail = async (emailData) => {
    try {
      console.log('📧 Sending email with data:', emailData);
      console.log('📧 Transaction ID:', lastTransaction?.id);

      const result = await sendReceiptEmail({
        ...emailData,
        transactionId: lastTransaction.id
      });

      console.log('📧 Email send result:', result);
      console.log('📧 Result success:', result.success);
      console.log('📧 Result message:', result.message);

      if (result && result.success === true) {
        setNotification({
          show: true,
          type: 'success',
          message: 'Struk berhasil dikirim ke email!'
        });
      } else {
        setNotification({
          show: true,
          type: 'error',
          message: result?.message || 'Gagal mengirim struk ke email'
        });
      }

      // Return result for EmailReceiptModal
      return result;

    } catch (error) {
      console.error('❌ Error sending receipt email:', error);
      console.error('❌ Error message:', error.message);
      setNotification({
        show: true,
        type: 'error',
        message: error.message || 'Terjadi kesalahan saat mengirim struk ke email'
      });

      // Return error result for EmailReceiptModal
      return {
        success: false,
        message: error.message || 'Terjadi kesalahan saat mengirim struk ke email'
      };
    }
  };

  const handleSendDeliveryReceiptEmail = async (emailData) => {
    try {
      console.log('📧 Sending delivery receipt email with data:', emailData);
      console.log('📧 Transaction ID:', deliveryTransactionData?.id);

      const result = await sendReceiptEmail({
        ...emailData,
        transactionId: deliveryTransactionData.id,
        deliveryInfo: {
          isDelivery: true,
          customer: deliveryTransactionData.customer,
          deliveryAddress: deliveryTransactionData.deliveryAddress,
          paymentMethod: deliveryTransactionData.paymentMethod
        }
      });

      if (result && result.success === true) {
        setNotification({
          show: true,
          type: 'success',
          message: 'Struk delivery berhasil dikirim ke email!'
        });
      } else {
        setNotification({
          show: true,
          type: 'error',
          message: result?.message || 'Gagal mengirim struk delivery ke email'
        });
      }

      return result;

    } catch (error) {
      console.error('❌ Error sending delivery receipt email:', error);
      setNotification({
        show: true,
        type: 'error',
        message: error.message || 'Terjadi kesalahan saat mengirim struk delivery ke email'
      });

      return {
        success: false,
        message: error.message || 'Terjadi kesalahan saat mengirim struk delivery ke email'
      };
    }
  };

  const handleCloseDeliveryReceipt = () => {
    setShowDeliveryReceiptModal(false);
    setDeliveryData(null);
    setDeliveryTransactionData(null);
    setSelectedCustomer(null); // Clear customer after closing receipt
  };

  const handleSendDeliveryEmail = () => {
    if (deliveryTransactionData) {
      setShowDeliveryReceiptModal(false);
      setShowEmailReceiptModal(true);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Notification
        type={notification.type}
        message={notification.message}
        isVisible={notification.show}
        onClose={() => setNotification({ ...notification, show: false })}
      />

      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-900">Kasir - {shopSettings?.name || 'Raka Shop'}</h1>
            <div className="flex items-center space-x-4">
              {/* Add Customer Button */}
              <button
                onClick={() => setShowAddCustomerModal(true)}
                className="flex items-center space-x-2 bg-green-600 text-white px-3 py-2 rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
              >
                <UserPlus className="h-4 w-4" />
                <span>Tambah Pelanggan</span>
              </button>

              {selectedCustomer ? (
                <div className="flex items-center space-x-3 bg-blue-50 px-3 py-1 rounded-lg">
                  <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-bold">
                    {selectedCustomer.name.charAt(0)}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-gray-900">{selectedCustomer.name}</div>
                    {selectedCustomer.city && (
                      <div className="text-xs text-gray-600 flex items-center">
                        <Building className="h-3 w-3 mr-1" />
                        {selectedCustomer.city}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={handleRemoveCustomer}
                    className="text-red-600 hover:text-red-800"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowCustomerModal(true)}
                  className="flex items-center space-x-1 text-blue-600 hover:text-blue-800"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Pilih Pelanggan</span>
                </button>
              )}
              <button
                onClick={() => setShowProfileModal(true)}
                className="flex items-center space-x-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
              >
                <User className="h-4 w-4" />
                <span>Kasir: {user?.name}</span>
              </button>
              {lowStockProducts.length > 0 && (
                <div className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm">
                  {lowStockProducts.length} produk stok rendah
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex h-[calc(100vh-80px)]">
        {/* Product List - Left Side */}
        <div className="flex-1 flex flex-col">
          {/* Search and Filter */}
          <div className="bg-white p-4 border-b">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  type="text"
                  placeholder="Cari produk..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <select
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="">Semua Kategori</option>
                {categories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Products Grid */}
          <div className="flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredProducts.map(product => (
                <div
                  key={product.id}
                  className={`bg-white rounded-lg shadow-md overflow-hidden cursor-pointer transform transition-all duration-200 hover:scale-105 hover:shadow-lg ${
                    product.stock === 0 ? 'opacity-50' : ''
                  }`}
                  onClick={() => handleAddToCart(product)}
                >
                  <div className="aspect-square overflow-hidden">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-gray-900 mb-1 truncate">{product.name}</h3>
                    <p className="text-blue-600 font-bold mb-2">{formatCurrency(product.price)}</p>
                    <div className="flex items-center justify-between">
                      <span className={`text-sm ${product.stock <= 10 ? 'text-red-600' : 'text-gray-600'}`}>
                        Stok: {product.stock}
                      </span>
                      <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs">
                        {product.category}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Cart - Right Side */}
        <div className="w-96 bg-white border-l shadow-lg flex flex-col">
          <div className="p-4 border-b">
            <div className="flex items-center">
              <ShoppingCart className="h-6 w-6 text-gray-600 mr-2" />
              <h2 className="text-xl font-semibold">Keranjang</h2>
              <span className="ml-auto bg-blue-600 text-white px-2 py-1 rounded-full text-sm">
                {items.length}
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {items.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <ShoppingCart className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Keranjang kosong</p>
              </div>
            ) : (
              items.map(item => (
                <div key={item.product.id} className="bg-gray-50 rounded-lg p-3">
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-medium text-sm flex-1">{item.product.name}</h4>
                    <button
                      onClick={() => removeItem(item.product.id)}
                      className="text-red-600 hover:text-red-800 ml-2"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-blue-600 font-semibold text-sm">
                      {formatCurrency(item.product.price)}
                    </span>
                    
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                        className="w-6 h-6 rounded-full bg-gray-300 flex items-center justify-center hover:bg-gray-400 transition-colors"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-8 text-center font-semibold">{item.quantity}</span>
                      <button
                        onClick={() => {
                          if (item.quantity < item.product.stock) {
                            updateQuantity(item.product.id, item.quantity + 1);
                          }
                        }}
                        disabled={item.quantity >= item.product.stock}
                        className="w-6 h-6 rounded-full bg-gray-300 flex items-center justify-center hover:bg-gray-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  
                  <div className="text-right mt-2">
                    <span className="font-bold text-gray-900">
                      {formatCurrency(item.quantity * item.product.price)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {items.length > 0 && (
            <div className="border-t p-4 space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span>Subtotal:</span>
                  <span>{formatCurrency(total)}</span>
                </div>
                

                
                <div className="flex justify-between items-center text-lg font-bold border-t pt-2">
                  <span>Total:</span>
                  <span className="text-blue-600">{formatCurrency(total)}</span>
                </div>
              </div>
              

              
              <div className="space-y-2">
                <button
                  onClick={() => setShowPaymentModal(true)}
                  disabled={processing}
                  className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors font-semibold disabled:opacity-50"
                >
                  {processing ? 'Memproses...' : 'Bayar'}
                </button>
                <button
                  onClick={() => setShowDeliveryModal(true)}
                  disabled={processing}
                  className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition-colors font-semibold disabled:opacity-50 flex items-center justify-center"
                >
                  <Truck className="h-4 w-4 mr-2" />
                  {processing ? 'Memproses...' : 'Delivery'}
                </button>
                <button
                  onClick={() => {
                    clearCart();
                    setSelectedCustomer(null);
                    setIsDeliveryOrder(false);
                    setDeliveryData(null);
                    setShowDeliveryInvoice(false);
                    setShowDeliveryReceiptModal(false);
                    setDeliveryTransactionData(null);
                  }}
                  className="w-full bg-gray-300 text-gray-700 py-3 rounded-lg hover:bg-gray-400 transition-colors"
                >
                  Batal
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      <Modal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        title="Metode Pembayaran"
      >
        <div className="space-y-4">
          {isDeliveryOrder && selectedCustomer && (
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <div className="flex items-center mb-2">
                <Truck className="h-5 w-5 text-green-600 mr-2" />
                <span className="font-semibold text-green-800">Pesanan Delivery</span>
              </div>
              <div className="text-sm text-green-700">
                <p><span className="font-medium">Pelanggan:</span> {selectedCustomer.name}</p>
                <p><span className="font-medium">Alamat:</span> {selectedCustomer.address}</p>
                {selectedCustomer.city && (
                  <p><span className="font-medium">Kota:</span> {selectedCustomer.city}</p>
                )}
                <p><span className="font-medium">Pembayaran:</span> {
                  paymentMethod === 'cod' ? 'Cash on Delivery (COD)' :
                  paymentMethod === 'cash' ? 'Tunai (Dibayar Sekarang)' :
                  paymentMethod === 'card' ? 'Kartu (Dibayar Sekarang)' : 'Digital Wallet (Dibayar Sekarang)'
                }</p>
              </div>
            </div>
          )}

          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex justify-between items-center text-lg font-semibold">
              <span>Total Pembayaran:</span>
              <span className="text-blue-600">{formatCurrency(total)}</span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-sm font-medium text-gray-700">
              {isDeliveryOrder ? 'Metode Pembayaran Terpilih:' : 'Pilih Metode Pembayaran:'}
            </div>
            {isDeliveryOrder && (
              <div className="text-xs text-blue-600 bg-blue-50 p-2 rounded">
                💡 Metode pembayaran telah dipilih saat setup delivery
              </div>
            )}
              
              <label className={`flex items-center p-3 border rounded-lg ${isDeliveryOrder ? 'cursor-not-allowed opacity-75' : 'cursor-pointer hover:bg-gray-50'}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cash"
                  checked={paymentMethod === 'cash'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={isDeliveryOrder}
                  className="mr-3"
                />
                <Banknote className="h-5 w-5 mr-2 text-green-600" />
                <span>Tunai</span>
              </label>

              <label className={`flex items-center p-3 border rounded-lg ${isDeliveryOrder ? 'cursor-not-allowed opacity-75' : 'cursor-pointer hover:bg-gray-50'}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="card"
                  checked={paymentMethod === 'card'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={isDeliveryOrder}
                  className="mr-3"
                />
                <CreditCard className="h-5 w-5 mr-2 text-blue-600" />
                <span>Kartu</span>
              </label>

              <label className={`flex items-center p-3 border rounded-lg ${isDeliveryOrder ? 'cursor-not-allowed opacity-75' : 'cursor-pointer hover:bg-gray-50'}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="digital"
                  checked={paymentMethod === 'digital'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={isDeliveryOrder}
                  className="mr-3"
                />
                <Smartphone className="h-5 w-5 mr-2 text-purple-600" />
                <span>Digital Wallet</span>
              </label>

              {/* COD option for delivery orders */}
              {isDeliveryOrder && (
                <label className={`flex items-center p-3 border rounded-lg ${isDeliveryOrder ? 'cursor-not-allowed opacity-75' : 'cursor-pointer hover:bg-gray-50'}`}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    disabled={isDeliveryOrder}
                    className="mr-3"
                  />
                  <Truck className="h-5 w-5 mr-2 text-orange-600" />
                  <span>Cash on Delivery (COD)</span>
                </label>
              )}
            </div>

          <div className="flex space-x-3 pt-4">
            <button
              onClick={() => {
                setShowPaymentModal(false);
                if (isDeliveryOrder) {
                  setIsDeliveryOrder(false);
                  setSelectedCustomer(null);
                  setPaymentMethod('cash');
                }
              }}
              className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400 transition-colors"
            >
              Batal
            </button>
            <button
              onClick={handleProcessTransaction}
              disabled={processing}
              className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {processing 
                ? 'Memproses...' 
                : isDeliveryOrder 
                ? 'Proses Pesanan Delivery' 
                : 'Proses Pembayaran'
              }
            </button>
          </div>
        </div>
      </Modal>

      {/* Receipt Modal */}
      <Modal
        isOpen={showReceiptModal}
        onClose={() => setShowReceiptModal(false)}
        title="Struk Transaksi"
        size="md"
      >
        {lastTransaction && (
          <Receipt
            transaction={lastTransaction}
            customer={selectedCustomer}
            onPrint={() => {
              window.print();
              setShowReceiptModal(false);
            }}
            onSendEmail={handleSendEmail}
          />
        )}
      </Modal>

      {/* Customer Selection Modal */}
      <Modal
        isOpen={showCustomerModal}
        onClose={() => {
          setShowCustomerModal(false);
          setCustomerSearchTerm(''); // Reset search when closing modal
        }}
        title="Pilih Pelanggan"
      >
        <div className="space-y-3">
          <div className="mb-4">
            <input
              type="text"
              placeholder="Cari pelanggan berdasarkan nama, email, telepon, atau kota..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
              value={customerSearchTerm}
              onChange={(e) => setCustomerSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="max-h-96 overflow-y-auto">
            {customers
              .filter(customer =>
                customer.isActive &&
                (customer.name.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                 customer.email.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                 customer.phone.includes(customerSearchTerm) ||
                 (customer.city && customer.city.toLowerCase().includes(customerSearchTerm.toLowerCase())))
              )
              .map(customer => (
                <div
                  key={customer.id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"
                  onClick={() => handleSelectCustomer(customer)}
                >
                  <div className="flex items-center space-x-3">
                    <div className="h-10 w-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">
                      {customer.name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-medium">{customer.name}</div>
                      <div className="text-sm text-gray-600">{customer.phone}</div>
                      {customer.city && (
                        <div className="text-xs text-gray-500 flex items-center">
                          <Building className="h-3 w-3 mr-1" />
                          {customer.city}
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              ))
            }
          </div>
          
          {customers.filter(c => c.isActive).length === 0 && (
            <div className="text-center py-4 text-gray-500">
              Belum ada pelanggan terdaftar
            </div>
          )}
        </div>
      </Modal>

      {/* Add Customer Modal */}
      <AddCustomerModal
        isOpen={showAddCustomerModal}
        onClose={() => setShowAddCustomerModal(false)}
        onCustomerAdded={handleCustomerAdded}
      />

      {/* Email Receipt Modal */}
      <EmailReceiptModal
        isOpen={showEmailReceiptModal}
        onClose={() => setShowEmailReceiptModal(false)}
        transaction={deliveryTransactionData || lastTransaction}
        customer={deliveryTransactionData?.customer || selectedCustomer}
        onSendEmail={deliveryTransactionData ? handleSendDeliveryReceiptEmail : handleSendReceiptEmail}
      />

      {/* Delivery Receipt Modal */}
      <Modal
        isOpen={showDeliveryReceiptModal}
        onClose={handleCloseDeliveryReceipt}
        title="Struk Pembelian Delivery"
        size="md"
      >
        {deliveryTransactionData && (
          <div>
            <Receipt
              transaction={deliveryTransactionData}
              customer={deliveryTransactionData.customer}
              onPrint={() => {
                window.print();
                handleCloseDeliveryReceipt();
              }}
              onSendEmail={handleSendDeliveryEmail}
            />
            <div className="mt-4 flex space-x-3">
              <button
                onClick={handleCloseDeliveryReceipt}
                className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400 transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delivery Modal */}
      <DeliveryModal
        isOpen={showDeliveryModal}
        onClose={() => setShowDeliveryModal(false)}
        customers={customers}
        cartItems={items}
        total={total}
        onSelectCustomer={handleDeliveryCustomerSelect}
      />

      {/* Delivery Invoice Modal */}
      <Modal
        isOpen={showDeliveryInvoice}
        onClose={() => setShowDeliveryInvoice(false)}
        title="Invoice Delivery"
        size="xl"
      >
        {deliveryData ? (
          <div>
            {(() => {
              console.log('🚫 Modal rendering with deliveryData:', deliveryData);
              console.log('🚫 Modal rendering with items:', items);
              console.log('🚫 Modal rendering with total:', total);
              return null;
            })()}
            <DeliveryInvoice
              deliveryData={deliveryData}
              cartItems={items}
              total={total}
              onProcessDelivery={handleProcessDelivery}
              onBack={handleDeliveryInvoiceBack}
            />
          </div>
        ) : (
          <div className="p-6 text-center">
            <p className="text-red-600">Error: Delivery data not available</p>
            <button
              onClick={() => setShowDeliveryInvoice(false)}
              className="mt-4 px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
            >
              Close
            </button>
          </div>
        )}
      </Modal>

      {/* Profile Modal */}
      <Modal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        title="Profil Kasir"
      >
        <div className="space-y-4">
          <div className="flex items-center space-x-4">
            <div className="h-16 w-16 rounded-full bg-blue-600 flex items-center justify-center text-white text-xl font-bold">
              {user?.name.charAt(0)}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{user?.name}</h3>
              <p className="text-gray-600">@{user?.username}</p>
              <p className="text-sm text-blue-600 capitalize">{user?.role}</p>
            </div>
          </div>

          <div className="border-t pt-4">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Status:</span>
                <span className="text-green-600 font-semibold">Aktif</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Login terakhir:</span>
                <span className="text-gray-900">{new Date().toLocaleDateString('id-ID')}</span>
              </div>
            </div>
          </div>

          <div className="border-t pt-4">
            <button
              onClick={handleLogout}
              className="w-full bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 transition-colors flex items-center justify-center"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};