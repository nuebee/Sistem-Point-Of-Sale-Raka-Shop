import React from 'react';
import { TrendingUp, TrendingDown, Users, ShoppingCart, Package, CreditCard } from 'lucide-react';
import { formatCurrency } from '../../utils/format.js';

export const PerformanceDashboard = ({ transactions = [] }) => {
  // Calculate current period metrics (last 30 days)
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
  
  const currentPeriod = transactions.filter(t => new Date(t.date) >= thirtyDaysAgo);
  const previousPeriod = transactions.filter(t => {
    const date = new Date(t.date);
    return date >= sixtyDaysAgo && date < thirtyDaysAgo;
  });

  // Calculate metrics
  const currentSales = currentPeriod.reduce((sum, t) => sum + (t.total || 0), 0);
  const previousSales = previousPeriod.reduce((sum, t) => sum + (t.total || 0), 0);
  const salesGrowth = previousSales > 0 ? ((currentSales - previousSales) / previousSales) * 100 : 0;

  const currentTransactionCount = currentPeriod.length;
  const previousTransactionCount = previousPeriod.length;
  const transactionGrowth = previousTransactionCount > 0 ? 
    ((currentTransactionCount - previousTransactionCount) / previousTransactionCount) * 100 : 0;

  const avgTransactionValue = currentTransactionCount > 0 ? currentSales / currentTransactionCount : 0;
  const prevAvgTransactionValue = previousTransactionCount > 0 ? previousSales / previousTransactionCount : 0;
  const avgValueGrowth = prevAvgTransactionValue > 0 ? 
    ((avgTransactionValue - prevAvgTransactionValue) / prevAvgTransactionValue) * 100 : 0;

  const totalItems = currentPeriod.reduce((sum, t) => 
    sum + (t.items || []).reduce((itemSum, item) => itemSum + (item.quantity || 0), 0), 0);
  const prevTotalItems = previousPeriod.reduce((sum, t) => 
    sum + (t.items || []).reduce((itemSum, item) => itemSum + (item.quantity || 0), 0), 0);
  const itemsGrowth = prevTotalItems > 0 ? ((totalItems - prevTotalItems) / prevTotalItems) * 100 : 0;

  // Calculate unique customers
  const uniqueCustomers = new Set(currentPeriod.filter(t => t.customer).map(t => t.customer)).size;
  const prevUniqueCustomers = new Set(previousPeriod.filter(t => t.customer).map(t => t.customer)).size;
  const customerGrowth = prevUniqueCustomers > 0 ? 
    ((uniqueCustomers - prevUniqueCustomers) / prevUniqueCustomers) * 100 : 0;

  // Top payment method
  const paymentMethods = currentPeriod.reduce((acc, t) => {
    const method = t.paymentMethod || 'unknown';
    acc[method] = (acc[method] || 0) + 1;
    return acc;
  }, {});
  
  const topPaymentMethod = Object.entries(paymentMethods)
    .sort(([,a], [,b]) => b - a)[0] || ['cash', 0];

  const metrics = [
    {
      title: 'Total Penjualan',
      value: formatCurrency(currentSales),
      growth: salesGrowth,
      icon: TrendingUp,
      color: 'green',
      subtitle: '30 hari terakhir'
    },
    {
      title: 'Jumlah Transaksi',
      value: currentTransactionCount.toString(),
      growth: transactionGrowth,
      icon: ShoppingCart,
      color: 'blue',
      subtitle: 'transaksi'
    },
    {
      title: 'Rata-rata Nilai',
      value: formatCurrency(avgTransactionValue),
      growth: avgValueGrowth,
      icon: CreditCard,
      color: 'purple',
      subtitle: 'per transaksi'
    },
    {
      title: 'Items Terjual',
      value: totalItems.toString(),
      growth: itemsGrowth,
      icon: Package,
      color: 'orange',
      subtitle: 'unit produk'
    },
    {
      title: 'Customer Aktif',
      value: uniqueCustomers.toString(),
      growth: customerGrowth,
      icon: Users,
      color: 'teal',
      subtitle: 'pelanggan unik'
    },
    {
      title: 'Metode Populer',
      value: {
        'cash': 'Tunai',
        'card': 'Kartu',
        'digital': 'Digital',
        'cod': 'COD'
      }[topPaymentMethod[0]] || topPaymentMethod[0],
      growth: null,
      icon: CreditCard,
      color: 'indigo',
      subtitle: `${topPaymentMethod[1]} transaksi`
    }
  ];

  const getColorClasses = (color) => {
    const colors = {
      green: 'bg-green-100 text-green-600',
      blue: 'bg-blue-100 text-blue-600',
      purple: 'bg-purple-100 text-purple-600',
      orange: 'bg-orange-100 text-orange-600',
      teal: 'bg-teal-100 text-teal-600',
      indigo: 'bg-indigo-100 text-indigo-600',
    };
    return colors[color] || colors.blue;
  };

  const getGrowthColor = (growth) => {
    if (growth > 0) return 'text-green-600';
    if (growth < 0) return 'text-red-600';
    return 'text-gray-600';
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Dashboard Performa</h3>
          <div className="text-sm text-gray-600">
            Perbandingan dengan 30 hari sebelumnya
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {metrics.map((metric, index) => (
            <div key={index} className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3">
                    <div className={`p-2 rounded-lg ${getColorClasses(metric.color)}`}>
                      <metric.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">{metric.title}</p>
                      <p className="text-xl font-bold text-gray-900">{metric.value}</p>
                    </div>
                  </div>
                  
                  <div className="mt-2 flex items-center justify-between">
                    <p className="text-xs text-gray-500">{metric.subtitle}</p>
                    {metric.growth !== null && (
                      <div className={`flex items-center text-xs font-medium ${getGrowthColor(metric.growth)}`}>
                        {metric.growth > 0 ? (
                          <TrendingUp className="h-3 w-3 mr-1" />
                        ) : metric.growth < 0 ? (
                          <TrendingDown className="h-3 w-3 mr-1" />
                        ) : null}
                        {Math.abs(metric.growth).toFixed(1)}%
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
