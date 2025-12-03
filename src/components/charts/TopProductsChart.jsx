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

export const TopProductsChart = ({ transactions = [] }) => {
  // Calculate top products from transactions
  const topProducts = transactions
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
    .slice(0, 8); // Show top 8 products

  const data = {
    labels: topProducts.map(product => {
      // Truncate long product names
      const name = product.name || 'Unknown';
      return name.length > 15 ? name.substring(0, 15) + '...' : name;
    }),
    datasets: [
      {
        label: 'Kuantitas Terjual',
        data: topProducts.map(product => product.quantity),
        backgroundColor: [
          'rgba(34, 197, 94, 0.8)',   // Green
          'rgba(59, 130, 246, 0.8)',  // Blue
          'rgba(168, 85, 247, 0.8)',  // Purple
          'rgba(245, 158, 11, 0.8)',  // Orange
          'rgba(239, 68, 68, 0.8)',   // Red
          'rgba(20, 184, 166, 0.8)',  // Teal
          'rgba(236, 72, 153, 0.8)',  // Pink
          'rgba(156, 163, 175, 0.8)',  // Gray
        ],
        borderColor: [
          'rgb(34, 197, 94)',
          'rgb(59, 130, 246)',
          'rgb(168, 85, 247)',
          'rgb(245, 158, 11)',
          'rgb(239, 68, 68)',
          'rgb(20, 184, 166)',
          'rgb(236, 72, 153)',
          'rgb(156, 163, 175)',
        ],
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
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
        text: 'Produk Terlaris (Top 8)',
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
          title: function(context) {
            const index = context[0].dataIndex;
            return topProducts[index]?.name || 'Unknown Product';
          },
          label: function(context) {
            const index = context.dataIndex;
            const product = topProducts[index];
            return [
              `Kuantitas: ${context.parsed.y} pcs`,
              `Total Penjualan: ${formatCurrency(product?.total || 0)}`
            ];
          }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(0, 0, 0, 0.1)',
        },
        ticks: {
          stepSize: 1,
          font: {
            size: 11
          },
          callback: function(value) {
            return Math.floor(value) === value ? value : '';
          }
        },
        title: {
          display: true,
          text: 'Kuantitas (pcs)',
          font: {
            size: 12,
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
            size: 10
          }
        },
        title: {
          display: true,
          text: 'Nama Produk',
          font: {
            size: 12,
            weight: 'bold'
          }
        }
      }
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
