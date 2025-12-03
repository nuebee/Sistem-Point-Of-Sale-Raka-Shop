import React, { useMemo } from 'react';
import { Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  Title
} from 'chart.js';
import { Building, Users, TrendingUp } from 'lucide-react';

// Register Chart.js components
ChartJS.register(ArcElement, Tooltip, Legend, Title);

export const CityChart = ({ customers }) => {
  const cityData = useMemo(() => {
    if (!customers || customers.length === 0) {
      return {
        labels: ['Tidak Ada Data'],
        datasets: [{
          data: [1],
          backgroundColor: ['#E5E7EB'],
          borderColor: ['#9CA3AF'],
          borderWidth: 1
        }],
        statistics: {
          totalCustomers: 0,
          citiesCount: 0,
          topCity: null
        }
      };
    }

    // Filter customers yang memiliki kota
    const customersWithCity = customers.filter(customer => customer.city && customer.city.trim() !== '');

    // Group customers by city
    const cityGroups = customersWithCity.reduce((acc, customer) => {
      const cityName = customer.city.trim();
      if (!acc[cityName]) {
        acc[cityName] = {
          name: cityName,
          count: 0,
          customers: []
        };
      }
      acc[cityName].count++;
      acc[cityName].customers.push(customer);
      return acc;
    }, {});

    // Sort by count descending
    const sortedCities = Object.values(cityGroups).sort((a, b) => b.count - a.count);

    // Prepare chart data
    const labels = sortedCities.map(city => city.name);
    const data = sortedCities.map(city => city.count);

    // Generate colors
    const colors = [
      '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
      '#06B6D4', '#F97316', '#84CC16', '#EC4899', '#6366F1',
      '#14B8A6', '#F43F5E', '#A855F7', '#0EA5E9', '#22C55E'
    ];

    const backgroundColors = labels.map((_, index) => colors[index % colors.length]);
    const borderColors = backgroundColors.map(color => color + 'DD'); // Add transparency for border

    // Calculate statistics
    const totalCustomers = customers.length;
    const citiesCount = sortedCities.length;
    const topCity = sortedCities.length > 0 ? sortedCities[0] : null;

    // Add "Unknown City" if there are customers without city
    const customersWithoutCity = customers.length - customersWithCity.length;
    if (customersWithoutCity > 0) {
      labels.push('Belum Ada Kota');
      data.push(customersWithoutCity);
      backgroundColors.push('#9CA3AF');
      borderColors.push('#6B7280');
    }

    return {
      labels,
      datasets: [{
        data,
        backgroundColor: backgroundColors,
        borderColor: borderColors,
        borderWidth: 2
      }],
      statistics: {
        totalCustomers,
        citiesCount,
        topCity,
        customersWithoutCity,
        customersWithCity: customersWithCity.length
      }
    };
  }, [customers]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          padding: 15,
          font: {
            size: 12
          },
          generateLabels: function(chart) {
            const data = chart.data;
            if (data.labels.length && data.datasets.length) {
              const dataset = data.datasets[0];
              const total = dataset.data.reduce((a, b) => a + b, 0);

              return data.labels.map((label, i) => {
                const value = dataset.data[i];
                const percentage = ((value / total) * 100).toFixed(1);

                return {
                  text: `${label} (${value})`,
                  fillStyle: dataset.backgroundColor[i],
                  strokeStyle: dataset.borderColor[i],
                  lineWidth: dataset.borderWidth,
                  hidden: false,
                  index: i,
                  percentage: percentage
                };
              });
            }
            return [];
          }
        }
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            const label = context.label || '';
            const value = context.parsed || 0;
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = ((value / total) * 100).toFixed(1);
            return `${label}: ${value} pelanggan (${percentage}%)`;
          }
        }
      },
      title: {
        display: false
      }
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <Building className="h-5 w-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900">Distribusi Pelanggan per Kota</h3>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-50 rounded-lg p-3">
          <div className="flex items-center space-x-2">
            <Users className="h-4 w-4 text-blue-600" />
            <span className="text-sm text-gray-600">Total Pelanggan</span>
          </div>
          <div className="text-xl font-bold text-blue-600 mt-1">
            {cityData.statistics.totalCustomers}
          </div>
        </div>

        <div className="bg-green-50 rounded-lg p-3">
          <div className="flex items-center space-x-2">
            <Building className="h-4 w-4 text-green-600" />
            <span className="text-sm text-gray-600">Total Kota</span>
          </div>
          <div className="text-xl font-bold text-green-600 mt-1">
            {cityData.statistics.citiesCount}
          </div>
        </div>

        {cityData.statistics.topCity && (
          <div className="bg-purple-50 rounded-lg p-3">
            <div className="flex items-center space-x-2">
              <TrendingUp className="h-4 w-4 text-purple-600" />
              <span className="text-sm text-gray-600">Kota Terbanyak</span>
            </div>
            <div className="text-sm font-bold text-purple-600 mt-1 truncate">
              {cityData.statistics.topCity.name}
            </div>
            <div className="text-xs text-purple-600">
              {cityData.statistics.topCity.count} pelanggan
            </div>
          </div>
        )}

        {cityData.statistics.customersWithoutCity > 0 && (
          <div className="bg-orange-50 rounded-lg p-3">
            <div className="flex items-center space-x-2">
              <Building className="h-4 w-4 text-orange-600" />
              <span className="text-sm text-gray-600">Belum Ada Kota</span>
            </div>
            <div className="text-xl font-bold text-orange-600 mt-1">
              {cityData.statistics.customersWithoutCity}
            </div>
          </div>
        )}
      </div>

      {/* Chart Container */}
      <div className="relative" style={{ height: '300px' }}>
        {cityData.statistics.customersWithCity > 0 ? (
          <Pie data={cityData} options={chartOptions} />
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-sm font-medium text-gray-900">Belum Ada Data Kota</h3>
              <p className="text-xs text-gray-500 mt-1">
                Tambahkan informasi kota pada data pelanggan untuk melihat analisis distribusi
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Top Cities List */}
      {cityData.statistics.customersWithCity > 0 && (
        <div className="mt-6 pt-6 border-t border-gray-200">
          <h4 className="text-sm font-medium text-gray-900 mb-3">Kota dengan Pelanggan Terbanyak</h4>
          <div className="space-y-2">
            {cityData.labels.slice(0, 5).map((cityName, index) => {
              const cityIndex = cityData.labels.indexOf(cityName);
              const count = cityData.datasets[0].data[cityIndex];
              const total = cityData.datasets[0].data.reduce((a, b) => a + b, 0);
              const percentage = ((count / total) * 100).toFixed(1);
              const color = cityData.datasets[0].backgroundColor[cityIndex];

              return (
                <div key={cityName} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span className="text-sm text-gray-700">{cityName}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-medium text-gray-900">{count}</span>
                    <span className="text-xs text-gray-500 ml-1">({percentage}%)</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};