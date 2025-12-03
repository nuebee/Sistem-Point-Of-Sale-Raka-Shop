import React, { createContext, useContext, useReducer } from 'react';
import { loginApi } from '../services/mockApi';

const authReducer = (state, action) => {
  switch (action.type) {
    case 'LOGIN_START':
      return { ...state, loading: true };
    case 'LOGIN_SUCCESS':
      return { user: action.payload, loading: false, initialized: true };
    case 'LOGIN_FAILURE':
      return { user: null, loading: false, initialized: true };
    case 'LOGOUT':
      return { user: null, loading: false, initialized: true };
    case 'INITIALIZE':
      return { ...state, initialized: true };
    default:
      return state;
  }
};

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, { user: null, loading: false, initialized: false });

  const login = async (username, password) => {
    dispatch({ type: 'LOGIN_START' });
    
    try {
      const user = await loginApi(username, password);
      if (user) {
        dispatch({ type: 'LOGIN_SUCCESS', payload: user });
        localStorage.setItem('user', JSON.stringify(user));
        return true;
      } else {
        dispatch({ type: 'LOGIN_FAILURE' });
        return false;
      }
    } catch (error) {
      dispatch({ type: 'LOGIN_FAILURE' });
      return false;
    }
  };

  const logout = () => {
    dispatch({ type: 'LOGOUT' });
    localStorage.removeItem('user');
    localStorage.removeItem('token'); // Also remove the auth token
  };

  // Check if user is stored in localStorage on mount
  React.useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      const user = JSON.parse(storedUser);
      dispatch({ type: 'LOGIN_SUCCESS', payload: user });
    } else {
      dispatch({ type: 'INITIALIZE' });
    }
  }, []);

  const value = {
    user: state.user,
    login,
    logout,
    loading: state.loading,
    initialized: state.initialized
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};