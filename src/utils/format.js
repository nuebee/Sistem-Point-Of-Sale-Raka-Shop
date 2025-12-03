export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatDate = (date) => {
  const dateObj = new Date(date);

  // Handle invalid dates
  if (isNaN(dateObj.getTime())) {
    return 'Tanggal Tidak Valid';
  }

  // Use Indonesian timezone (WIB - GMT+7)
  return dateObj.toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};