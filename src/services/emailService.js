// Email service untuk mengirim struk ke pelanggan

export const sendReceiptEmail = async (emailData) => {
  try {
    const token = localStorage.getItem('token');
    console.log('📧 Sending email with token:', token ? 'Token exists' : 'No token');
    console.log('📧 Email data:', emailData);

    const response = await fetch('http://localhost:5000/api/transactions/send-receipt-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(emailData)
    });

    // Check response status first
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('❌ Backend response error:', errorData);
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('✅ Backend response:', data);
    console.log('✅ Response success:', data.success);
    console.log('✅ Response message:', data.message);

    // Pastikan response format konsisten
    if (!data.success) {
      throw new Error(data.message || 'Backend reported failure');
    }

    return data;
  } catch (error) {
    console.error('❌ Frontend error:', error);
    console.error('❌ Error message:', error.message);
    console.error('❌ Error stack:', error.stack);
    throw error;
  }
};