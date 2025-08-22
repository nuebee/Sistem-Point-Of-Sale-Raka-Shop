import React, { useState, useMemo } from 'react';
import { Search, ShoppingCart, Trash2, Plus, Minus, CreditCard, Banknote, Smartphone, User, LogOut } from 'lucide-react';
import { useProducts } from '../contexts/ProductContext';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Product } from '../types';
import { formatCurrency } from '../utils/format';
import { processTransactionApi } from '../services/mockApi';
import { Modal } from '../components/Modal';
import { Receipt } from '../components/Receipt';
import { Notification } from '../components/Notification';

export const CashierPage: React.FC = () => {
  const { products, categories, loading } = useProducts();
  const { items, addItem, updateQuantity, removeItem, clearCart, total } = useCart();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'digital'>('cash');
  const [processing, setProcessing] = useState(false);
  const [lastTransaction, setLastTransaction] = useState(null);
  const [notification, setNotification] = useState({ show: false, type: 'success' as const, message: '' });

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

  const handleAddToCart = (product: Product) => {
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

  const handleProcessTransaction = async () => {
    if (items.length === 0) return;

    setProcessing(true);
    try {
      const transaction = await processTransactionApi({
        items,
        total,
        paymentMethod,
        cashierId: user!.id,
        cashierName: user!.name
      });
      
      setLastTransaction(transaction);
      setShowPaymentModal(false);
      setShowReceiptModal(true);
      clearCart();
      
      setNotification({
        show: true,
        type: 'success',
        message: 'Transaksi berhasil diproses!'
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
            <h1 className="text-2xl font-bold text-gray-900">Kasir - Raka Shop</h1>
            <div className="flex items-center space-x-4">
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
              <div className="flex justify-between items-center text-lg font-bold">
                <span>Total:</span>
                <span className="text-blue-600">{formatCurrency(total)}</span>
              </div>
              
              <div className="space-y-2">
                <button
                  onClick={() => setShowPaymentModal(true)}
                  className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors font-semibold"
                >
                  Bayar
                </button>
                <button
                  onClick={clearCart}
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
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex justify-between items-center text-lg font-semibold">
              <span>Total Pembayaran:</span>
              <span className="text-blue-600">{formatCurrency(total)}</span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-sm font-medium text-gray-700">Pilih Metode Pembayaran:</div>
            
            <label className="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
              <input
                type="radio"
                name="paymentMethod"
                value="cash"
                checked={paymentMethod === 'cash'}
                onChange={(e) => setPaymentMethod(e.target.value as 'cash')}
                className="mr-3"
              />
              <Banknote className="h-5 w-5 mr-2 text-green-600" />
              <span>Tunai</span>
            </label>

            <label className="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
              <input
                type="radio"
                name="paymentMethod"
                value="card"
                checked={paymentMethod === 'card'}
                onChange={(e) => setPaymentMethod(e.target.value as 'card')}
                className="mr-3"
              />
              <CreditCard className="h-5 w-5 mr-2 text-blue-600" />
              <span>Kartu</span>
            </label>

            <label className="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
              <input
                type="radio"
                name="paymentMethod"
                value="digital"
                checked={paymentMethod === 'digital'}
                onChange={(e) => setPaymentMethod(e.target.value as 'digital')}
                className="mr-3"
              />
              <Smartphone className="h-5 w-5 mr-2 text-purple-600" />
              <span>Digital Wallet</span>
            </label>
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              onClick={() => setShowPaymentModal(false)}
              className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400 transition-colors"
            >
              Batal
            </button>
            <button
              onClick={handleProcessTransaction}
              disabled={processing}
              className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {processing ? 'Memproses...' : 'Proses Pembayaran'}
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
            onPrint={() => {
              window.print();
              setShowReceiptModal(false);
            }}
          />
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