import React, { useState, useEffect } from 'react';
import { TrendingUp, ShoppingCart, Package, AlertTriangle } from 'lucide-react';
import { DashboardStats } from '../types';
import { getDashboardStatsApi } from '../services/mockApi';
import { formatCurrency } from '../utils/format';
import { useProducts } from '../contexts/ProductContext';

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    todaySales: 0,
    todayTransactions: 0,
    lowStockProducts: 0,
    totalProducts: 0
  });
  const [loading, setLoading] = useState(true);
  const { products } = useProducts();

  const lowStockProducts = products.filter(p => p.stock <= 10 && p.isActive);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const data = await getDashboardStatsApi();
        setStats(data);
      } catch (error) {
        console.error('Error loading dashboard stats:', error);
      } finally {
        setLoading(false);
      }
    };

    loadStats();
  }, []);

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
      value: formatCurrency(stats.todaySales),
      icon: TrendingUp,
      color: 'bg-emerald-500',
      bgColor: 'bg-emerald-50',
      textColor: 'text-emerald-600'
    },
    {
      title: 'Transaksi Hari Ini',
      value: stats.todayTransactions.toString(),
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
      value: stats.lowStockProducts.toString(),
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
      {lowStockProducts.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <div className="flex items-center mb-4">
            <AlertTriangle className="h-5 w-5 text-yellow-600 mr-2" />
            <h3 className="text-lg font-semibold text-yellow-800">Peringatan Stok Rendah</h3>
          </div>
          <p className="text-yellow-700 mb-4">
            Produk berikut memiliki stok yang rendah (≤ 10):
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {lowStockProducts.slice(0, 6).map(product => (
              <div key={product.id} className="bg-white rounded-lg p-4 border border-yellow-200">
                <div className="flex items-center">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-12 w-12 rounded-lg object-cover"
                  />
                  <div className="ml-3 flex-1">
                    <h4 className="font-semibold text-gray-900 text-sm">{product.name}</h4>
                    <p className="text-sm text-gray-600">Stok: {product.stock}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {lowStockProducts.length > 6 && (
            <p className="text-yellow-700 mt-4 text-sm">
              Dan {lowStockProducts.length - 6} produk lainnya...
            </p>
          )}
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