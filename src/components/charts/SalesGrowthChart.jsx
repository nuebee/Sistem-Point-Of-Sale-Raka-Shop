import React, { useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { Calendar, TrendingUp } from 'lucide-react';
import { formatCurrency } from '../../utils/format.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export const SalesGrowthChart = ({ transactions = [] }) => {
  const [viewMode, setViewMode] = useState('daily'); // daily, weekly

  // Process data based on view mode
  const processData = () => {
    const salesData = {};

    transactions.forEach(transaction => {
      const date = new Date(transaction.date || new Date());
      let key, label;

      switch (viewMode) {
        case 'daily':
          key = date.toISOString().split('T')[0]; // YYYY-MM-DD
          label = date.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: '2-digit'
          });
          break;
        case 'weekly':
          // Get the week number and year
          const startOfYear = new Date(date.getFullYear(), 0, 1);
          const weekNumber = Math.ceil(((date - startOfYear) / 86400000 + startOfYear.getDay() + 1) / 7);
          key = `${date.getFullYear()}-W${String(weekNumber).padStart(2, '0')}`;
          label = `Minggu ${weekNumber}`;
          break;
        default:
          return;
      }

      if (!salesData[key]) {
        salesData[key] = { total: 0, label };
      }
      salesData[key].total += transaction.total || 0;
    });

    // Convert to arrays and sort
    const sortedKeys = Object.keys(salesData).sort();
    const labels = sortedKeys.map(key => salesData[key].label);
    const values = sortedKeys.map(key => salesData[key].total);

    return { labels, values };
  };

  const { labels, values } = processData();

  // Calculate growth percentages
  const growthData = values.map((value, index) => {
    if (index === 0) return 0;
    const previousValue = values[index - 1];
    return previousValue > 0 ? ((value - previousValue) / previousValue) * 100 : 0;
  });

  const data = {
    labels,
    datasets: [
      {
        label: 'Penjualan',
        data: values,
        borderColor: 'rgb(34, 197, 94)',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: 'rgb(34, 197, 94)',
        pointBorderColor: 'white',
        pointBorderWidth: 2,
        pointRadius: 6,
        pointHoverRadius: 8,
        yAxisID: 'y',
      },
      {
        label: 'Pertumbuhan (%)',
        data: growthData,
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderWidth: 2,
        fill: false,
        tension: 0.4,
        pointBackgroundColor: 'rgb(59, 130, 246)',
        pointBorderColor: 'white',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
        yAxisID: 'y1',
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          padding: 20,
          usePointStyle: true,
          font: {
            size: 12,
            weight: 'bold'
          }
        }
      },
      title: {
        display: true,
        text: `Trend Penjualan ${viewMode === 'daily' ? 'Harian' : 'Mingguan'}`,
        font: {
          size: 18,
          weight: 'bold'
        },
        padding: {
          bottom: 30
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: 'white',
        bodyColor: 'white',
        borderColor: 'rgb(34, 197, 94)',
        borderWidth: 1,
        callbacks: {
          title: function(context) {
            return `Periode: ${context[0].label}`;
          },
          label: function(context) {
            if (context.datasetIndex === 0) {
              return `Penjualan: ${formatCurrency(context.parsed.y)}`;
            } else {
              return `Pertumbuhan: ${context.parsed.y.toFixed(1)}%`;
            }
          },
          afterLabel: function(context) {
            if (context.datasetIndex === 0 && context.dataIndex > 0) {
              const growth = growthData[context.dataIndex];
              const trend = growth > 0 ? '📈 Naik' : growth < 0 ? '📉 Turun' : '➡️ Stagnan';
              return `${trend} ${Math.abs(growth).toFixed(1)}%`;
            }
            return '';
          }
        }
      }
    },
    scales: {
      y: {
        type: 'linear',
        display: true,
        position: 'left',
        beginAtZero: true,
        grid: {
          color: 'rgba(34, 197, 94, 0.1)',
        },
        ticks: {
          callback: function(value) {
            return formatCurrency(value);
          },
          font: {
            size: 11
          }
        },
        title: {
          display: true,
          text: 'Penjualan (Rp)',
          color: 'rgb(34, 197, 94)',
          font: {
            size: 14,
            weight: 'bold'
          }
        }
      },
      y1: {
        type: 'linear',
        display: true,
        position: 'right',
        grid: {
          drawOnChartArea: false,
        },
        ticks: {
          callback: function(value) {
            return `${value.toFixed(0)}%`;
          },
          font: {
            size: 11
          }
        },
        title: {
          display: true,
          text: 'Pertumbuhan (%)',
          color: 'rgb(59, 130, 246)',
          font: {
            size: 14,
            weight: 'bold'
          }
        }
      },
      x: {
        grid: {
          display: false,
        },
        ticks: {
          maxRotation: 45,
          font: {
            size: 11
          }
        }
      }
    },
    interaction: {
      intersect: false,
      mode: 'index',
    },
  };

  const getViewModeText = () => {
    switch (viewMode) {
      case 'daily': return 'Harian';
      case 'weekly': return 'Mingguan';
      default: return 'Harian';
    }
  };

  const getTotalSales = () => {
    return values.reduce((sum, value) => sum + value, 0);
  };

  const getAverageGrowth = () => {
    const validGrowth = growthData.filter(g => !isNaN(g) && isFinite(g));
    return validGrowth.length > 0 ? validGrowth.reduce((sum, g) => sum + g, 0) / validGrowth.length : 0;
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      {/* Header with controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 space-y-4 sm:space-y-0">
        <div className="flex items-center space-x-3">
          <div className="bg-green-100 p-2 rounded-lg">
            <TrendingUp className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Analisis Pertumbuhan Penjualan</h3>
            <p className="text-sm text-gray-600">Trend penjualan dan pertumbuhan {getViewModeText().toLowerCase()}</p>
          </div>
        </div>
        
        <div className="flex space-x-2">
          {['daily', 'weekly'].map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                viewMode === mode
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {mode === 'daily' ? 'Harian' : 'Mingguan'}
            </button>
          ))}
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Penjualan</p>
              <p className="text-lg font-bold text-gray-900">{formatCurrency(getTotalSales())}</p>
            </div>
            <Calendar className="h-8 w-8 text-gray-400" />
          </div>
        </div>
        
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Rata-rata Pertumbuhan</p>
              <p className={`text-lg font-bold ${getAverageGrowth() >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {getAverageGrowth().toFixed(1)}%
              </p>
            </div>
            <TrendingUp className={`h-8 w-8 ${getAverageGrowth() >= 0 ? 'text-green-400' : 'text-red-400'}`} />
          </div>
        </div>
        
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Jumlah Periode</p>
              <p className="text-lg font-bold text-gray-900">{values.length}</p>
            </div>
            <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-sm font-bold text-blue-600">{values.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="h-96">
        {values.length > 0 ? (
          <Line data={data} options={options} />
        ) : (
          <div className="flex items-center justify-center h-full text-gray-500">
            <div className="text-center">
              <TrendingUp className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Tidak ada data penjualan untuk periode ini</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
