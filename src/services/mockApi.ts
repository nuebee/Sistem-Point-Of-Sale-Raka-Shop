import { User, Product, Transaction, DashboardStats, Customer, ResetSalesResponse } from '../types';

// Base API URL - update this to match your backend URL
const API_BASE_URL = 'http://localhost:5000/api';

// Helper function to handle API requests with authentication
const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
  const token = localStorage.getItem('token');
  
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || 'API request failed');
  }
  
  return response.json();
};

// API Authentication functions
export const loginApi = async (username: string, password: string): Promise<User | null> => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, password }),
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Invalid credentials');
    }
    
    const data = await response.json();
    // Store the token in localStorage for authentication
    if (data.token) {
      localStorage.setItem('token', data.token);
    }
    
    return data.user;
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
};

// API Product functions
export const getProductsApi = async (): Promise<Product[]> => {
  return apiRequest('/products');
};

export const addProductApi = async (product: Omit<Product, 'id'>): Promise<Product> => {
  return apiRequest('/products', {
    method: 'POST',
    body: JSON.stringify(product),
  });
};

export const updateProductApi = async (id: string, updates: Partial<Product>): Promise<Product | null> => {
  return apiRequest(`/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  });
};

export const deleteProductApi = async (id: string): Promise<boolean> => {
  return apiRequest(`/products/${id}`, {
    method: 'DELETE',
  });
};

// API Customer functions
export const getCustomersApi = async (): Promise<Customer[]> => {
  return apiRequest('/customers');
};

export const addCustomerApi = async (customer: Omit<Customer, 'id'>): Promise<Customer> => {
  return apiRequest('/customers', {
    method: 'POST',
    body: JSON.stringify(customer),
  });
};

export const updateCustomerApi = async (id: string, updates: Partial<Customer>): Promise<Customer | null> => {
  return apiRequest(`/customers/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  });
};

export const deleteCustomerApi = async (id: string): Promise<boolean> => {
  return apiRequest(`/customers/${id}`, {
    method: 'DELETE',
  });
};

export const getCustomerByIdApi = async (id: string): Promise<Customer | null> => {
  return apiRequest(`/customers/${id}`);
};

// API Transaction functions
export const processTransactionApi = async (transaction: Omit<Transaction, 'id' | 'date'>): Promise<Transaction> => {
  return apiRequest('/transactions', {
    method: 'POST',
    body: JSON.stringify(transaction),
  });
};

export const getDashboardStatsApi = async (): Promise<DashboardStats> => {
  return apiRequest('/transactions/stats');
};

export const getTransactionsApi = async (startDate?: string, endDate?: string): Promise<Transaction[]> => {
  let url = '/transactions';
  const params = new URLSearchParams();
  
  if (startDate) params.append('startDate', startDate);
  if (endDate) params.append('endDate', endDate);
  
  if (params.toString()) {
    url += `?${params.toString()}`;
  }
  
  return apiRequest(url);
};

export const getFinancialTransactionsApi = async (startDate?: string, endDate?: string): Promise<Transaction[]> => {
  let url = '/transactions/financial';
  const params = new URLSearchParams();
  
  if (startDate) params.append('startDate', startDate);
  if (endDate) params.append('endDate', endDate);
  
  if (params.toString()) {
    url += `?${params.toString()}`;
  }
  
  return apiRequest(url);
};

export const resetAllSalesApi = async (): Promise<ResetSalesResponse> => {
  return apiRequest('/reports/sales/reset', {
    method: 'DELETE',
    body: JSON.stringify({ confirm: true }),
  });
};

// API User functions
export const getUsersApi = async (): Promise<User[]> => {
  return apiRequest('/users');
};

export const addUserApi = async (user: Omit<User, 'id'>): Promise<User> => {
  return apiRequest('/users', {
    method: 'POST',
    body: JSON.stringify(user),
  });
};

export const updateUserApi = async (id: string, updates: Partial<User & { password?: string }>): Promise<User | null> => {
  return apiRequest(`/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  });
};

export const deleteUserApi = async (id: string): Promise<boolean> => {
  return apiRequest(`/users/${id}`, {
    method: 'DELETE',
  });
};