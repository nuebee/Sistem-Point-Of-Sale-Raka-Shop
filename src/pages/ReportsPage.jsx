import React, { useState, useEffect } from 'react';
import { Calendar, TrendingUp, Download, Filter, BarChart3, RotateCcw, Truck, Store } from 'lucide-react';
import { getTransactionsApi, resetAllSalesApi, getFinancialTransactionsApi } from '../services/mockApi';
import { formatCurrency, formatDate } from '../utils/format.js';
import { SalesGrowthChart } from '../components/charts/SalesGrowthChart.jsx';
import { useToast } from '../components/Toast.jsx';

export const ReportsPage = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [deliveryFilter, setDeliveryFilter] = useState(''); // New state for delivery filter
  const [monthFilter, setMonthFilter] = useState(''); // New state for month filter
  const [showCharts, setShowCharts] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  
  const { success, error, ToastContainer } = useToast();

  // Helper function to generate month options based on actual transaction data
  const getMonthOptions = () => {
    if (!transactions || transactions.length === 0) {
      return [];
    }

    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];

    // Get unique months from transaction data
    const transactionMonths = new Set();
    transactions.forEach(transaction => {
      const date = new Date(transaction.createdAt || transaction.date);
      if (!isNaN(date.getTime())) {
        const year = date.getFullYear();
        const month = date.getMonth();
        const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
        transactionMonths.add(monthKey);
      }
    });

    // Convert to array and sort by date (newest first)
    const sortedMonths = Array.from(transactionMonths).sort((a, b) => {
      const [yearA, monthA] = a.split('-').map(Number);
      const [yearB, monthB] = b.split('-').map(Number);
      return new Date(yearB, monthB - 1) - new Date(yearA, monthA - 1);
    });

    // Generate options for months that have transactions
    const options = sortedMonths.map(monthKey => {
      const [year, month] = monthKey.split('-').map(Number);
      return {
        value: monthKey,
        label: `${months[month - 1]} ${year}`,
        year: year,
        month: month - 1
      };
    });

    return options;
  };

  // Filter transactions based on selected month
  const filterByMonth = (transactions) => {
    if (!monthFilter) return transactions;

    const [year, month] = monthFilter.split('-').map(Number);
    const startDateFilter = new Date(year, month - 1, 1);
    const endDateFilter = new Date(year, month, 0, 23, 59, 59, 999);

    return transactions.filter(transaction => {
      const transactionDate = new Date(transaction.createdAt || transaction.date);
      return transactionDate >= startDateFilter && transactionDate <= endDateFilter;
    });
  };

  const loadTransactions = async () => {
    setLoading(true);
    try {
      const data = await getFinancialTransactionsApi(startDate, endDate);
      setTransactions(data);
    } catch (error) {
      console.error('Error loading transactions:', error);
    }
    setLoading(false);
  };

  const resetAllSales = async () => {
    setResetLoading(true);
    try {
      const result = await resetAllSalesApi();
      if (result.success) {
        // Reload transactions after reset
        await loadTransactions();
        success(`Berhasil menghapus ${result.deletedCount} transaksi penjualan`, 'Reset Penjualan Berhasil');
        setShowResetConfirm(false);
        
        // Trigger a refresh of customer data since totalSpent values are affected
        window.dispatchEvent(new CustomEvent('salesReset'));
      } else {
        error(`Gagal menghapus transaksi: ${result.message}`, 'Gagal Mereset Penjualan');
      }
    } catch (error) {
      console.error('Error resetting sales:', error);
      error('Terjadi kesalahan saat menghapus semua transaksi penjualan.', 'Gagal Mereset Penjualan');
    } finally {
      setResetLoading(false);
    }
  };

  useEffect(() => {
    loadTransactions();
  }, [startDate, endDate]);

  let filteredTransactions = transactions.filter(transaction => {
    // Payment method filter
    const paymentMatch = !paymentFilter || transaction.paymentMethod === paymentFilter;

    // Delivery filter
    let deliveryMatch = true;
    if (deliveryFilter === 'delivery') {
      deliveryMatch = transaction.isDelivery === true;
    } else if (deliveryFilter === 'instore') {
      deliveryMatch = transaction.isDelivery !== true;
    }

    return paymentMatch && deliveryMatch;
  });

  // Apply month filter
  filteredTransactions = filterByMonth(filteredTransactions);

  const totalSales = filteredTransactions.reduce((sum, t) => sum + (t.total || 0), 0);
  const totalTransactions = filteredTransactions.length;
  const averageTransaction = totalTransactions > 0 ? totalSales / totalTransactions : 0;

  // Pagination logic
  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentTransactions = filteredTransactions.slice(indexOfFirstItem, indexOfLastItem);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [paymentFilter, deliveryFilter, startDate, endDate, monthFilter, itemsPerPage]);

  const salesByPaymentMethod = filteredTransactions.reduce((acc, transaction) => {
    const method = transaction.paymentMethod || 'unknown';
    acc[method] = (acc[method] || 0) + (transaction.total || 0);
    return acc;
  }, {});

  const topProducts = filteredTransactions
    .flatMap(t => t.items || [])
    .filter(item => item && item.product) // Filter out invalid items
    .reduce((acc, item) => {
      const existing = acc.find(p => p.productId === item.product.id);
      if (existing) {
        existing.quantity += item.quantity || 0;
        existing.total += (item.quantity || 0) * (item.product.price || 0);
      } else {
        acc.push({
          productId: item.product.id,
          name: item.product.name || 'Unknown Product',
          quantity: item.quantity || 0,
          total: (item.quantity || 0) * (item.product.price || 0)
        });
      }
      return acc;
    }, [])
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  const exportToCSV = () => {
    const headers = ['Tanggal', 'No Transaksi', 'Kasir', 'Total', 'Metode Pembayaran', 'Tipe', 'Items'];
    const csvData = filteredTransactions.map(t => [
      new Date(t.createdAt || t.date || new Date()).toLocaleDateString('id-ID'),
      t.invoiceNumber || t.id || 'N/A',
      t.cashierName || 'N/A',
      t.total || 0,
      t.paymentMethod || 'N/A',
      t.isDelivery ? 'Delivery' : 'Toko Langsung',
      (t.items || []).map(item => item && item.product ? `${item.product.name || 'Unknown'} (${item.quantity || 0})` : 'N/A').join('; ')
    ]);

    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `laporan-penjualan-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Laporan Penjualan</h1>
          <p className="text-gray-600">Analisis dan laporan transaksi penjualan</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => setShowCharts(!showCharts)}
            className={`px-4 py-2 rounded-lg transition-colors flex items-center ${
              showCharts
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            <BarChart3 className="h-4 w-4 mr-2" />
            {showCharts ? 'Sembunyikan Grafik' : 'Tampilkan Grafik'}
          </button>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer text-sm font-medium text-gray-700"
          >
            <option value="">Pilih Bulan</option>
            {getMonthOptions().map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button
            onClick={exportToCSV}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center"
          >
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </button>
          <button
            onClick={() => setShowResetConfirm(true)}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors flex items-center"
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset Penjualan
          </button>
        </div>
      </div>

      
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center">
            <div className="bg-green-100 p-3 rounded-lg">
              <TrendingUp className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Penjualan</p>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(totalSales)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center">
            <div className="bg-blue-100 p-3 rounded-lg">
              <Calendar className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Jumlah Transaksi</p>
              <p className="text-2xl font-bold text-blue-600">{totalTransactions}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center">
            <div className="bg-purple-100 p-3 rounded-lg">
              <TrendingUp className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Rata-rata Transaksi</p>
              <p className="text-2xl font-bold text-purple-600">{formatCurrency(averageTransaction)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center">
            <div className="bg-orange-100 p-3 rounded-lg">
              <Truck className="h-6 w-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Delivery vs Toko</p>
              <div className="flex items-center space-x-2 mt-1">
                <span className="text-lg font-bold text-blue-600">
                  {filteredTransactions.filter(t => t.isDelivery).length}
                </span>
                <span className="text-gray-400">vs</span>
                <span className="text-lg font-bold text-green-600">
                  {filteredTransactions.filter(t => !t.isDelivery).length}
                </span>
              </div>
              <div className="flex items-center space-x-3 mt-1">
                <span className="text-xs text-blue-600">🚚 Delivery</span>
                <span className="text-xs text-green-600">🏪 Toko</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sales Growth Chart */}
      {showCharts && (
        <SalesGrowthChart transactions={filteredTransactions} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Payment Method Breakdown */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Pembayaran per Metode</h3>
          <div className="space-y-3">
            {Object.entries(salesByPaymentMethod).map(([method, total]) => (
              <div key={method} className="flex justify-between items-center">
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-blue-500 rounded-full mr-3"></div>
                  <span className="capitalize text-gray-700">{method}</span>
                </div>
                <span className="font-semibold text-gray-900">{formatCurrency(total || 0)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Products */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Produk Terlaris</h3>
          <div className="space-y-3">
            {topProducts.map((product, index) => (
              <div key={product.productId} className="flex justify-between items-center">
                <div className="flex items-center">
                  <span className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center text-xs font-semibold mr-3">
                    {index + 1}
                  </span>
                  <span className="text-gray-700">{product.name || 'Unknown Product'}</span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-gray-900">{product.quantity || 0} pcs</div>
                  <div className="text-xs text-gray-500">{formatCurrency(product.total || 0)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-lg shadow-sm">
        {/* Filter Controls */}
        <div className="bg-gray-50 p-4 border-b border-gray-200">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            <div className="flex flex-wrap gap-4 items-center">
              <div className="flex items-center space-x-2">
                <Calendar className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-600">Dari:</span>
                <input
                  type="date"
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 bg-white"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-600">Sampai:</span>
                <input
                  type="date"
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 bg-white"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>

              <div className="flex items-center space-x-2">
                <Filter className="h-4 w-4 text-gray-400" />
                <select
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 bg-white"
                  value={paymentFilter}
                  onChange={(e) => setPaymentFilter(e.target.value)}
                >
                  <option value="">Semua Pembayaran</option>
                  <option value="cash">Tunai</option>
                  <option value="card">Kartu</option>
                  <option value="digital">Digital Wallet</option>
                </select>
              </div>

              <div className="flex items-center space-x-2">
                <Truck className="h-4 w-4 text-gray-400" />
                <select
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 bg-white"
                  value={deliveryFilter}
                  onChange={(e) => setDeliveryFilter(e.target.value)}
                >
                  <option value="">Semua Transaksi</option>
                  <option value="delivery">🚚 Delivery</option>
                  <option value="instore">🏪 Toko Langsung</option>
                </select>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-600">Items:</span>
                <select
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 bg-white"
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1); // Reset to first page when changing items per page
                  }}
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Detail Transaksi</h3>
        </div>
        
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-white">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tanggal
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    No Transaksi
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Kasir
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Items
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tipe
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Pembayaran
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {currentTransactions.map((transaction) => (
                  <tr key={transaction.id || 'unknown'} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(transaction.createdAt || transaction.date || new Date())}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                      {transaction.invoiceNumber || transaction.id || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {transaction.cashierName || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {(transaction.items || []).length} item(s)
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {transaction.isDelivery ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          🚚 Delivery
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          🏪 Toko
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="capitalize bg-gray-100 text-gray-800 px-2 py-1 rounded text-sm">
                        {transaction.paymentMethod || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                      {formatCurrency(transaction.total || 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        
        {!loading && filteredTransactions.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            Tidak ada transaksi ditemukan
          </div>
        )}

        {/* Pagination */}
        {!loading && filteredTransactions.length > 0 && totalPages > 1 && (
          <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
            <div className="flex-1 flex justify-between sm:hidden">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  Menampilkan <span className="font-medium">{indexOfFirstItem + 1}</span> hingga{' '}
                  <span className="font-medium">{Math.min(indexOfLastItem, filteredTransactions.length)}</span> dari{' '}
                  <span className="font-medium">{filteredTransactions.length}</span> transaksi
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="sr-only">Previous</span>
                    <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </button>

                  {/* Page numbers */}
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }

                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                          currentPage === pageNum
                            ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                            : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                        } ${i === 0 ? 'rounded-l-md' : ''} ${i === 4 ? 'rounded-r-md' : ''}`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}

                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="sr-only">Next</span>
                    <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                    </svg>
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Konfirmasi Reset Penjualan</h3>
            <p className="text-gray-600 mb-6">
              Anda akan menghapus semua data penjualan. Tindakan ini tidak dapat dibatalkan.
              Apakah Anda yakin ingin melanjutkan?
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowResetConfirm(false)}
                disabled={resetLoading}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                onClick={resetAllSales}
                disabled={resetLoading}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center"
              >
                {resetLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Menghapus...
                  </>
                ) : (
                  'Hapus Semua'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Toast Notifications */}
      <ToastContainer />
    </div>
  );
};