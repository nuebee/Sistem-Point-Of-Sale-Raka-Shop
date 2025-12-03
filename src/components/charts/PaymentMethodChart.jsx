import React from 'react';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend
} from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { formatCurrency } from '../../utils/format.js';

ChartJS.register(ArcElement, Tooltip, Legend);

export const PaymentMethodChart = ({ transactions = [] }) => {
  // Group transactions by payment method
  const paymentMethods = transactions.reduce((acc, transaction) => {
    const method = transaction.paymentMethod || 'unknown';
    const methodName = {
      'cash': 'Tunai',
      'card': 'Kartu',
      'digital': 'Digital Wallet',
      'cod': 'Bayar di Tempat',
      'unknown': 'Tidak Diketahui'
    }[method] || method;
    
    acc[methodName] = (acc[methodName] || 0) + (transaction.total || 0);
    return acc;
  }, {});

  const colors = [
    'rgb(34, 197, 94)',   // Green for Cash
    'rgb(59, 130, 246)',   // Blue for Card
    'rgb(168, 85, 247)',   // Purple for Digital
    'rgb(245, 158, 11)',   // Orange for COD
    'rgb(156, 163, 175)',  // Gray for Unknown
  ];

  const data = {
    labels: Object.keys(paymentMethods),
    datasets: [
      {
        data: Object.values(paymentMethods),
        backgroundColor: colors.slice(0, Object.keys(paymentMethods).length),
        borderColor: colors.slice(0, Object.keys(paymentMethods).length).map(color => color),
        borderWidth: 2,
        hoverBorderWidth: 3,
        hoverOffset: 4,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 20,
          usePointStyle: true,
          pointStyle: 'circle',
          font: {
            size: 12,
            weight: 'bold'
          },
          generateLabels: function(chart) {
            const data = chart.data;
            const total = data.datasets[0].data.reduce((sum, value) => sum + value, 0);
            
            return data.labels.map((label, index) => {
              const value = data.datasets[0].data[index];
              const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
              
              return {
                text: `${label}: ${percentage}%`,
                fillStyle: data.datasets[0].backgroundColor[index],
                strokeStyle: data.datasets[0].borderColor[index],
                lineWidth: 2,
                pointStyle: 'circle',
                hidden: false,
                index: index
              };
            });
          }
        }
      },
      title: {
        display: true,
        text: 'Distribusi Metode Pembayaran',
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
            const label = context.label || '';
            const value = context.parsed;
            const total = context.dataset.data.reduce((sum, val) => sum + val, 0);
            const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
            return `${label}: ${formatCurrency(value)} (${percentage}%)`;
          }
        }
      }
    },
    cutout: '60%', // Makes it a doughnut chart
    animation: {
      animateRotate: true,
      animateScale: false,
      duration: 1000
    }
  };

  const totalAmount = Object.values(paymentMethods).reduce((sum, value) => sum + value, 0);

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="h-80 relative">
        <Doughnut data={data} options={options} />
        {/* Center text showing total */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center">
            <div className="text-sm text-gray-600">Total</div>
            <div className="text-lg font-bold text-gray-900">{formatCurrency(totalAmount)}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
