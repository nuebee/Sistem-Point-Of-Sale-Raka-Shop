const API_URL = 'http://localhost:5000/api';

export const dashboardService = {
  // Get dashboard statistics
  async getDashboardStats() {
    try {
      const response = await fetch(`${API_URL}/dashboard/stats`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      throw error;
    }
  },

  // Get sales trend for charts
  async getSalesTrend() {
    try {
      const response = await fetch(`${API_URL}/dashboard/sales-trend`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching sales trend:', error);
      throw error;
    }
  },

  // Get delivery orders for dashboard
  async getDeliveryOrders() {
    try {
      const response = await fetch(`${API_URL}/dashboard/delivery-orders`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching delivery orders:', error);
      throw error;
    }
  },

  // Complete delivery order (update status to delivered)
  async completeDeliveryOrder(orderId) {
    try {
      const response = await fetch(`${API_URL}/transactions/${orderId}/delivery-status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          status: 'delivered'
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return { success: true, data };
    } catch (error) {
      console.error('Error completing delivery order:', error);
      throw error;
    }
  }
};
