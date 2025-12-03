import React, { useState, useEffect } from 'react';
import { TrendingUp, ShoppingCart, Package, AlertTriangle, Truck, Clock, MapPin, CheckCircle } from 'lucide-react';
import { dashboardService } from '../services/dashboardService.js';
import { formatCurrency } from '../utils/format.js';
import { useProducts } from '../contexts/ProductContext.jsx';

export const AdminDashboard = () => {
  const [stats, setStats] = useState({
    salesToday: 0,
    transactionsToday: 0,
    lowStockCount: 0,
    totalProducts: 0,
    lowStockProducts: []
  });
  const [deliveryOrders, setDeliveryOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [completingOrders, setCompletingOrders] = useState(new Set());
  const { products } = useProducts();

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const [statsResponse, deliveryResponse] = await Promise.all([
          dashboardService.getDashboardStats(),
          dashboardService.getDeliveryOrders()
        ]);
        
        if (statsResponse.success) {
          setStats(statsResponse.data);
        }
        
        if (deliveryResponse.success) {
          setDeliveryOrders(deliveryResponse.data);
        }
      } catch (error) {
        console.error('Error loading dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  const handleCompleteOrder = async (orderId) => {
    try {
      setCompletingOrders(prev => new Set([...prev, orderId]));
      
      await dashboardService.completeDeliveryOrder(orderId);
      
      // Remove the completed order from the list since we only show active deliveries
      setDeliveryOrders(prev => prev.filter(order => order._id !== orderId));
      
    } catch (error) {
      console.error('Error completing delivery order:', error);
      alert('Gagal menyelesaikan pesanan. Silakan coba lagi.');
    } finally {
      setCompletingOrders(prev => {
        const newSet = new Set(prev);
        newSet.delete(orderId);
        return newSet;
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Penjualan Hari Ini',
      value: formatCurrency(stats.salesToday),
      icon: TrendingUp,
      color: 'bg-emerald-500',
      bgColor: 'bg-emerald-50',
      textColor: 'text-emerald-600'
    },
    {
      title: 'Transaksi Hari Ini',
      value: stats.transactionsToday.toString(),
      icon: ShoppingCart,
      color: 'bg-blue-500',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-600'
    },
    {
      title: 'Total Produk',
      value: stats.totalProducts.toString(),
      icon: Package,
      color: 'bg-purple-500',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-600'
    },
    {
      title: 'Stok Rendah',
      value: stats.lowStockCount.toString(),
      icon: AlertTriangle,
      color: 'bg-orange-500',
      bgColor: 'bg-orange-50',
      textColor: 'text-orange-600'
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600">Ringkasan aktivitas toko Anda</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <div key={index} className={`${stat.bgColor} rounded-xl p-6 shadow-sm`}>
            <div className="flex items-center">
              <div className={`${stat.color} p-3 rounded-lg`}>
                <stat.icon className="h-6 w-6 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                <p className={`text-2xl font-bold ${stat.textColor}`}>{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Low Stock Alert */}
      {stats.lowStockProducts && stats.lowStockProducts.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <div className="flex items-center mb-4">
            <AlertTriangle className="h-5 w-5 text-yellow-600 mr-2" />
            <h3 className="text-lg font-semibold text-yellow-800">Peringatan Stok Rendah</h3>
          </div>
          <p className="text-yellow-700 mb-4">
            Produk berikut memiliki stok yang rendah (≤ 10):
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stats.lowStockProducts.slice(0, 6).map(product => (
              <div key={product._id} className="bg-white rounded-lg p-4 border border-yellow-200">
                <div className="flex items-center">
                  <div className="h-12 w-12 rounded-lg bg-gray-200 flex items-center justify-center">
                    <Package className="h-6 w-6 text-gray-500" />
                  </div>
                  <div className="ml-3 flex-1">
                    <h4 className="font-semibold text-gray-900 text-sm">{product.name}</h4>
                    <p className="text-sm text-gray-600">Stok: {product.stock}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {stats.lowStockProducts.length > 6 && (
            <p className="text-yellow-700 mt-4 text-sm">
              Dan {stats.lowStockProducts.length - 6} produk lainnya...
            </p>
          )}
        </div>
      )}

      {/* Delivery Orders */}
      {deliveryOrders.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <Truck className="h-5 w-5 text-blue-600 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">Pesanan Delivery</h3>
            </div>
            <span className="bg-blue-100 text-blue-800 text-sm px-2 py-1 rounded-full">
              {deliveryOrders.length} pesanan aktif
            </span>
          </div>
          
          <div className="space-y-4">
            {deliveryOrders.slice(0, 5).map(order => (
              <div key={order._id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center mb-2">
                      <span className="font-semibold text-gray-900">
                        {order.customer?.name || 'Customer tidak tersedia'}
                      </span>
                      <span className={`ml-2 px-2 py-1 text-xs rounded-full ${
                        order.deliveryStatus === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        order.deliveryStatus === 'confirmed' ? 'bg-blue-100 text-blue-800' :
                        order.deliveryStatus === 'shipped' ? 'bg-purple-100 text-purple-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {order.deliveryStatus === 'pending' ? 'Menunggu' :
                         order.deliveryStatus === 'confirmed' ? 'Dikonfirmasi' :
                         order.deliveryStatus === 'shipped' ? 'Dikirim' : 'Terkirim'}
                      </span>
                    </div>
                    
                    <div className="text-sm text-gray-600 mb-2">
                      <div className="flex items-center mb-1">
                        <MapPin className="h-3 w-3 mr-1" />
                        <span>{order.deliveryAddress}</span>
                      </div>
                      <div className="flex items-center">
                        <Clock className="h-3 w-3 mr-1" />
                        <span>{new Date(order.createdAt).toLocaleDateString('id-ID')} - {new Date(order.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>

                    <div className="text-sm text-gray-500">
                      {order.items?.length} item(s) - {order.paymentMethod === 'cod' ? 'COD' : 'Bayar di Kasir'}
                    </div>
                  </div>
                  
                  <div className="text-right flex flex-col items-end gap-2">
                    <div className="text-lg font-semibold text-blue-600">
                      {formatCurrency(order.total)}
                    </div>
                    
                    {/* Complete Button - Only show for non-delivered orders */}
                    {order.deliveryStatus !== 'delivered' && order.deliveryStatus !== 'cancelled' && (
                      <button
                        onClick={() => handleCompleteOrder(order._id)}
                        disabled={completingOrders.has(order._id)}
                        className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                          completingOrders.has(order._id)
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            : 'bg-green-100 text-green-700 hover:bg-green-200'
                        }`}
                      >
                        {completingOrders.has(order._id) ? (
                          <>
                            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-green-600 mr-2"></div>
                            Menyelesaikan...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Selesaikan
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
            
            {deliveryOrders.length > 5 && (
              <div className="text-center py-2">
                <p className="text-sm text-gray-600">
                  Dan {deliveryOrders.length - 5} pesanan lainnya...
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Kategori Produk</h3>
          <div className="space-y-3">
            {Array.from(new Set(products.map(p => p.category))).map(category => {
              const categoryProducts = products.filter(p => p.category === category && p.isActive);
              return (
                <div key={category} className="flex justify-between items-center">
                  <span className="text-gray-600">{category}</span>
                  <span className="font-semibold text-gray-900">{categoryProducts.length}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Informasi Sistem</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Produk Aktif</span>
              <span className="font-semibold text-green-600">
                {products.filter(p => p.isActive).length}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Produk Nonaktif</span>
              <span className="font-semibold text-red-600">
                {products.filter(p => !p.isActive).length}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Total Nilai Stok</span>
              <span className="font-semibold text-blue-600">
                {formatCurrency(products.reduce((sum, p) => sum + (p.price * p.stock), 0))}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};