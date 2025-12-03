import React, { createContext, useContext, useReducer } from 'react';
import { getCustomersApi, addCustomerApi, updateCustomerApi, deleteCustomerApi } from '../services/mockApi.ts';

const customerReducer = (state, action) => {
  switch (action.type) {
    case 'LOADING_START':
      return { ...state, loading: true };
    case 'LOADING_END':
      return { ...state, loading: false };
    case 'SET_CUSTOMERS':
      return { customers: action.payload, loading: false };
    case 'ADD_CUSTOMER':
      return { customers: [...state.customers, action.payload], loading: false };
    case 'UPDATE_CUSTOMER':
      return {
        customers: state.customers.map(c => c.id === action.payload.id ? action.payload : c),
        loading: false
      };
    case 'DELETE_CUSTOMER':
      return {
        customers: state.customers.filter(c => c.id !== action.payload),
        loading: false
      };
    default:
      return state;
  }
};

const CustomerContext = createContext();

export const CustomerProvider = ({ children }) => {
  const [state, dispatch] = useReducer(customerReducer, { customers: [], loading: false });

  const addCustomer = async (customer) => {
    dispatch({ type: 'LOADING_START' });
    try {
      const newCustomer = await addCustomerApi(customer);
      dispatch({ type: 'ADD_CUSTOMER', payload: newCustomer });
      return newCustomer; // Return the new customer data
    } catch (error) {
      dispatch({ type: 'LOADING_END' });
      throw error;
    }
  };

  const updateCustomer = async (id, updates) => {
    dispatch({ type: 'LOADING_START' });
    try {
      const updatedCustomer = await updateCustomerApi(id, updates);
      if (updatedCustomer) {
        dispatch({ type: 'UPDATE_CUSTOMER', payload: updatedCustomer });
      }
    } catch (error) {
      dispatch({ type: 'LOADING_END' });
      throw error;
    }
  };

  const deleteCustomer = async (id) => {
    dispatch({ type: 'LOADING_START' });
    try {
      await deleteCustomerApi(id);
      dispatch({ type: 'DELETE_CUSTOMER', payload: id });
    } catch (error) {
      dispatch({ type: 'LOADING_END' });
      throw error;
    }
  };

  React.useEffect(() => {
    const loadCustomers = async () => {
      dispatch({ type: 'LOADING_START' });
      try {
        const customers = await getCustomersApi();
        dispatch({ type: 'SET_CUSTOMERS', payload: customers });
      } catch (error) {
        dispatch({ type: 'LOADING_END' });
      }
    };

    loadCustomers();
  }, []);

  // Auto-refresh customers every 5 seconds to get latest totalSpent updates
  React.useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const customers = await getCustomersApi();
        dispatch({ type: 'SET_CUSTOMERS', payload: customers });
      } catch (error) {
        console.error('Error auto-refreshing customers:', error);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // Listen for sales reset events to immediately update customer data
  React.useEffect(() => {
    const handleSalesReset = async () => {
      try {
        const customers = await getCustomersApi();
        dispatch({ type: 'SET_CUSTOMERS', payload: customers });
      } catch (error) {
        console.error('Error refreshing customers after sales reset:', error);
      }
    };

    window.addEventListener('salesReset', handleSalesReset);
    
    return () => {
      window.removeEventListener('salesReset', handleSalesReset);
    };
  }, []);

  const refreshCustomers = async () => {
    dispatch({ type: 'LOADING_START' });
    try {
      const customers = await getCustomersApi();
      dispatch({ type: 'SET_CUSTOMERS', payload: customers });
    } catch (error) {
      dispatch({ type: 'LOADING_END' });
      throw error;
    }
  };

  const value = {
    customers: state.customers,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    refreshCustomers,
    loading: state.loading
  };

  return (
    <CustomerContext.Provider value={value}>
      {children}
    </CustomerContext.Provider>
  );
};

export const useCustomers = () => {
  const context = useContext(CustomerContext);
  if (!context) {
    throw new Error('useCustomers must be used within a CustomerProvider');
  }
  return context;
};