import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { formatCurrency } from '../../utils/format.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

export const MonthlyPerformanceChart = ({ transactions = [] }) => {
  // Group transactions by month
  const monthlyData = transactions.reduce((acc, transaction) => {
    const date = new Date(transaction.date || new Date());
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const monthName = date.toLocaleDateString('id-ID', { 
      year: 'numeric', 
      month: 'short' 
    });
    
    if (!acc[monthKey]) {
      acc[monthKey] = {
        name: monthName,
        sales: 0,
        transactions: 0,
        items: 0
      };
    }
    
    acc[monthKey].sales += transaction.total || 0;
    acc[monthKey].transactions += 1;
    acc[monthKey].items += (transaction.items || []).reduce((sum, item) => sum + (item.quantity || 0), 0);
    
    return acc;
  }, {});

  // Convert to arrays and sort by month
  const sortedMonths = Object.keys(monthlyData).sort();
  const monthLabels = sortedMonths.map(key => monthlyData[key].name);
  const salesData = sortedMonths.map(key => monthlyData[key].sales);
  const transactionData = sortedMonths.map(key => monthlyData[key].transactions);

  const data = {
    labels: monthLabels,
    datasets: [
      {
        label: 'Penjualan (Rp)',
        data: salesData,
        backgroundColor: 'rgba(34, 197, 94, 0.8)',
        borderColor: 'rgb(34, 197, 94)',
        borderWidth: 2,
        borderRadius: 6,
        borderSkipped: false,
        yAxisID: 'y',
      },
      {
        label: 'Jumlah Transaksi',
        data: transactionData,
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
        borderColor: 'rgb(59, 130, 246)',
        borderWidth: 2,
        borderRadius: 6,
        borderSkipped: false,
        yAxisID: 'y1',
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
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
        text: 'Performa Penjualan Bulanan',
        font: {
          size: 16,
          weight: 'bold'
        },
        padding: {
          bottom: 20
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: 'white',
        bodyColor: 'white',
        borderColor: 'rgb(59, 130, 246)',
        borderWidth: 1,
        callbacks: {
          label: function(context) {
            const monthKey = sortedMonths[context.dataIndex];
            const monthInfo = monthlyData[monthKey];
            
            if (context.datasetIndex === 0) {
              return [
                `Penjualan: ${formatCurrency(context.parsed.y)}`,
                `Rata-rata per transaksi: ${formatCurrency(monthInfo.transactions > 0 ? monthInfo.sales / monthInfo.transactions : 0)}`
              ];
            } else {
              return [
                `Jumlah Transaksi: ${context.parsed.y}`,
                `Total Items Terjual: ${monthInfo.items} pcs`
              ];
            }
          }
        }
      }
    },
    scales: {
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
      },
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
            size: 10
          }
        },
        title: {
          display: true,
          text: 'Penjualan (Rp)',
          color: 'rgb(34, 197, 94)',
          font: {
            size: 12,
            weight: 'bold'
          }
        }
      },
      y1: {
        type: 'linear',
        display: true,
        position: 'right',
        beginAtZero: true,
        grid: {
          drawOnChartArea: false,
        },
        ticks: {
          stepSize: 1,
          font: {
            size: 10
          },
          callback: function(value) {
            return Math.floor(value) === value ? value : '';
          }
        },
        title: {
          display: true,
          text: 'Jumlah Transaksi',
          color: 'rgb(59, 130, 246)',
          font: {
            size: 12,
            weight: 'bold'
          }
        }
      },
    },
    animation: {
      duration: 1000,
      easing: 'easeOutQuart'
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="h-80">
        <Bar data={data} options={options} />
      </div>
    </div>
  );
};
