// Shop service API calls

export const getShopSettingsApi = async () => {
  try {
    const response = await fetch('http://localhost:5000/api/shop/settings', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error('Failed to fetch shop settings');
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching shop settings:', error);
    throw error;
  }
};

export const updateShopSettingsApi = async (shopData) => {
  try {
    console.log('📦 Updating shop settings API call...');
    console.log('📦 Shop data being sent:', shopData);
    console.log('📦 Token available:', localStorage.getItem('token') ? 'Yes' : 'No');

    const response = await fetch('http://localhost:5000/api/shop/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(shopData)
    });

    console.log('📦 Response status:', response.status);
    console.log('📦 Response headers:', response.headers);

    if (!response.ok) {
      const errorData = await response.json().catch((e) => {
        console.log('📦 Failed to parse error JSON:', e);
        return { message: `HTTP ${response.status} error` };
      });
      console.log('📦 Backend error response:', errorData);
      throw new Error(errorData.message || `Failed to update shop settings (HTTP ${response.status})`);
    }

    const data = await response.json();
    console.log('✅ API response data:', data);
    return data;
  } catch (error) {
    console.error('❌ Error updating shop settings:');
    console.error('❌ Error message:', error.message);
    console.error('❌ Error stack:', error.stack);
    throw error;
  }
};