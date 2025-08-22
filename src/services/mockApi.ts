import { User, Product, Transaction, DashboardStats } from '../types';

// Mock data
let users: User[] = [
  { id: '1', username: 'kasir1', role: 'kasir', name: 'Budi Santoso' },
  { id: '2', username: 'admin', role: 'pemilik', name: 'Raka Wijaya' }
];

const products: Product[] = [
  {
    id: '1',
    name: 'Coca Cola 330ml',
    price: 5000,
    stock: 50,
    category: 'Minuman',
    description: 'Minuman bersoda segar',
    image: 'https://images.pexels.com/photos/50593/coca-cola-cold-drink-soft-drink-coke-50593.jpeg?auto=compress&cs=tinysrgb&w=400',
    isActive: true
  },
  {
    id: '2',
    name: 'Chitato BBQ',
    price: 8000,
    stock: 25,
    category: 'Snack',
    description: 'Keripik kentang rasa BBQ',
    image: 'https://images.pexels.com/photos/4518842/pexels-photo-4518842.jpeg?auto=compress&cs=tinysrgb&w=400',
    isActive: true
  },
  {
    id: '3',
    name: 'Indomie Goreng',
    price: 3500,
    stock: 100,
    category: 'Makanan Instant',
    description: 'Mie instant goreng original',
    image: 'https://images.pexels.com/photos/8629016/pexels-photo-8629016.jpeg?auto=compress&cs=tinysrgb&w=400',
    isActive: true
  },
  {
    id: '4',
    name: 'Aqua 600ml',
    price: 3000,
    stock: 5,
    category: 'Minuman',
    description: 'Air mineral dalam kemasan',
    image: 'https://images.pexels.com/photos/1000084/pexels-photo-1000084.jpeg?auto=compress&cs=tinysrgb&w=400',
    isActive: true
  },
  {
    id: '5',
    name: 'Beng Beng',
    price: 2500,
    stock: 30,
    category: 'Snack',
    description: 'Wafer cokelat dengan kacang',
    image: 'https://images.pexels.com/photos/65882/chocolate-dark-coffee-confiserie-65882.jpeg?auto=compress&cs=tinysrgb&w=400',
    isActive: true
  },
  {
    id: '6',
    name: 'Teh Botol Sosro',
    price: 4000,
    stock: 40,
    category: 'Minuman',
    description: 'Teh dalam kemasan botol',
    image: 'https://images.pexels.com/photos/1638280/pexels-photo-1638280.jpeg?auto=compress&cs=tinysrgb&w=400',
    isActive: true
  }
];

let transactions: Transaction[] = [];

// Mock API functions
export const loginApi = async (username: string, password: string): Promise<User | null> => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  if (password === 'password123') {
    return users.find(user => user.username === username) || null;
  }
  return null;
};

export const getProductsApi = async (): Promise<Product[]> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return products;
};

export const addProductApi = async (product: Omit<Product, 'id'>): Promise<Product> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  const newProduct = { ...product, id: Date.now().toString() };
  products.push(newProduct);
  return newProduct;
};

export const updateProductApi = async (id: string, updates: Partial<Product>): Promise<Product | null> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  const productIndex = products.findIndex(p => p.id === id);
  if (productIndex >= 0) {
    products[productIndex] = { ...products[productIndex], ...updates };
    return products[productIndex];
  }
  return null;
};

export const deleteProductApi = async (id: string): Promise<boolean> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  const productIndex = products.findIndex(p => p.id === id);
  if (productIndex >= 0) {
    products.splice(productIndex, 1);
    return true;
  }
  return false;
};

export const processTransactionApi = async (transaction: Omit<Transaction, 'id' | 'date'>): Promise<Transaction> => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  const newTransaction: Transaction = {
    ...transaction,
    id: Date.now().toString(),
    date: new Date().toISOString()
  };
  
  // Update product stock
  newTransaction.items.forEach(item => {
    const product = products.find(p => p.id === item.product.id);
    if (product) {
      product.stock -= item.quantity;
    }
  });
  
  transactions.push(newTransaction);
  return newTransaction;
};

export const getDashboardStatsApi = async (): Promise<DashboardStats> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  
  const today = new Date().toDateString();
  const todayTransactions = transactions.filter(t => new Date(t.date).toDateString() === today);
  
  return {
    todaySales: todayTransactions.reduce((sum, t) => sum + t.total, 0),
    todayTransactions: todayTransactions.length,
    lowStockProducts: products.filter(p => p.stock <= 10).length,
    totalProducts: products.filter(p => p.isActive).length
  };
};

export const getTransactionsApi = async (startDate?: string, endDate?: string): Promise<Transaction[]> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  
  if (!startDate && !endDate) {
    return transactions;
  }
  
  return transactions.filter(t => {
    const transactionDate = new Date(t.date);
    const start = startDate ? new Date(startDate) : new Date(0);
    const end = endDate ? new Date(endDate) : new Date();
    
    return transactionDate >= start && transactionDate <= end;
  });
};

export const getUsersApi = async (): Promise<User[]> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return users;
};

export const addUserApi = async (user: Omit<User, 'id'>): Promise<User> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  
  // Check if username already exists
  if (users.find(u => u.username === user.username)) {
    throw new Error('Username already exists');
  }
  
  const newUser = { ...user, id: Date.now().toString() };
  users.push(newUser);
  return newUser;
};

export const updateUserApi = async (id: string, updates: Partial<User & { password?: string }>): Promise<User | null> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  
  const userIndex = users.findIndex(u => u.id === id);
  if (userIndex >= 0) {
    // Check if username already exists (excluding current user)
    if (updates.username && users.find(u => u.username === updates.username && u.id !== id)) {
      throw new Error('Username already exists');
    }
    
    // Remove password from updates before saving (in real app, hash and store separately)
    const { password, ...userUpdates } = updates;
    users[userIndex] = { ...users[userIndex], ...userUpdates };
    
    // In a real application, you would hash and store the password separately
    if (password) {
      console.log(`Password updated for user ${users[userIndex].username}`);
    }
    
    return users[userIndex];
  }
  return null;
};

export const deleteUserApi = async (id: string): Promise<boolean> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  
  const userIndex = users.findIndex(u => u.id === id);
  if (userIndex >= 0) {
    users.splice(userIndex, 1);
    return true;
  }
  return false;
};