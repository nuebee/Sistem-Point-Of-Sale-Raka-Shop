import { useState, useCallback } from 'react';

export const useConfirm = () => {
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: 'Konfirmasi',
    message: 'Apakah Anda yakin?',
    confirmText: 'Ya',
    cancelText: 'Batal',
    type: 'warning',
    onConfirm: () => {},
    loading: false
  });

  const confirm = useCallback((options = {}) => {
    return new Promise((resolve) => {
      setConfirmState({
        isOpen: true,
        title: options.title || 'Konfirmasi',
        message: options.message || 'Apakah Anda yakin?',
        confirmText: options.confirmText || 'Ya',
        cancelText: options.cancelText || 'Batal',
        type: options.type || 'warning',
        loading: false,
        onConfirm: async () => {
          if (options.onConfirm) {
            setConfirmState(prev => ({ ...prev, loading: true }));
            try {
              await options.onConfirm();
              resolve(true);
            } catch (error) {
              console.error('Confirmation action failed:', error);
              resolve(false);
            }
          } else {
            resolve(true);
          }
          setConfirmState(prev => ({ ...prev, isOpen: false, loading: false }));
        }
      });
    });
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmState(prev => ({ ...prev, isOpen: false, loading: false }));
  }, []);

  return {
    confirm,
    confirmState,
    closeConfirm
  };
};
