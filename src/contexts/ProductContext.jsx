import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { getProductsApi, addProductApi, updateProductApi, deleteProductApi } from '../services/mockApi';

const productReducer = (state, action) => {
  switch (action.type) {
    case 'LOADING_START':
      return { ...state, loading: true };
    case 'LOADING_END':
      return { ...state, loading: false };
    case 'SET_PRODUCTS':
      return { products: action.payload, loading: false };
    case 'ADD_PRODUCT':
      return { products: [...state.products, action.payload], loading: false };
    case 'UPDATE_PRODUCT':
      return {
        products: state.products.map(p => p.id === action.payload.id ? action.payload : p),
        loading: false
      };
    case 'DELETE_PRODUCT':
      return {
        products: state.products.filter(p => p.id !== action.payload),
        loading: false
      };
    default:
      return state;
  }
};

const ProductContext = createContext();

export const ProductProvider = ({ children }) => {
  const [state, dispatch] = useReducer(productReducer, { products: [], loading: false });

  const categories = React.useMemo(() => {
    const uniqueCategories = [...new Set(state.products.map(p => p.category))];
    return uniqueCategories.sort();
  }, [state.products]);

  const addProduct = async (product) => {
    dispatch({ type: 'LOADING_START' });
    try {
      const newProduct = await addProductApi(product);
      dispatch({ type: 'ADD_PRODUCT', payload: newProduct });
    } catch (error) {
      dispatch({ type: 'LOADING_END' });
      throw error;
    }
  };

  const updateProduct = async (id, updates) => {
    dispatch({ type: 'LOADING_START' });
    try {
      const updatedProduct = await updateProductApi(id, updates);
      if (updatedProduct) {
        dispatch({ type: 'UPDATE_PRODUCT', payload: updatedProduct });
      }
    } catch (error) {
      dispatch({ type: 'LOADING_END' });
      throw error;
    }
  };

  const deleteProduct = async (id) => {
    dispatch({ type: 'LOADING_START' });
    try {
      await deleteProductApi(id);
      dispatch({ type: 'DELETE_PRODUCT', payload: id });
    } catch (error) {
      dispatch({ type: 'LOADING_END' });
      throw error;
    }
  };

  useEffect(() => {
    const loadProducts = async () => {
      dispatch({ type: 'LOADING_START' });
      try {
        const products = await getProductsApi();
        dispatch({ type: 'SET_PRODUCTS', payload: products });
      } catch (error) {
        dispatch({ type: 'LOADING_END' });
      }
    };

    loadProducts();
  }, []);

  const value = {
    products: state.products,
    categories,
    addProduct,
    updateProduct,
    deleteProduct,
    loading: state.loading
  };

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};

export const useProducts = () => {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error('useProducts must be used within a ProductProvider');
  }
  return context;
};