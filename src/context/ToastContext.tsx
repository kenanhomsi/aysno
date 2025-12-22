import React, { createContext, useContext, useState, ReactNode } from 'react';
import Toast, { ToastType } from '../components/Toast';

type ToastOptions = {
  type?: ToastType;
  duration?: number;
  actionLabel?: string;
  onAction?: () => void | Promise<void>;
};

interface ToastContextType {
  showToast: (message: string, options?: ToastOptions) => void;
  showError: (message: string) => void;
  showSuccess: (message: string) => void;
  showInfo: (message: string) => void;
  showWarning: (message: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{
    message: string;
    type: ToastType;
    visible: boolean;
    duration: number;
    actionLabel?: string;
    onAction?: () => void | Promise<void>;
  }>({
    message: '',
    type: 'info',
    visible: false,
    duration: 3000,
    actionLabel: undefined,
    onAction: undefined,
  });

  const showToast = (
    message: string,
    { type = 'info', duration = 3000, actionLabel, onAction }: ToastOptions = {}
  ) => {
    setToast({
      message,
      type,
      visible: true,
      duration,
      actionLabel,
      onAction,
    });
  };

  const showError = (message: string) => {
    showToast(message, { type: 'error', duration: 4000 });
  };

  const showSuccess = (message: string) => {
    showToast(message, { type: 'success', duration: 3000 });
  };

  const showInfo = (message: string) => {
    showToast(message, { type: 'info', duration: 3000 });
  };

  const showWarning = (message: string) => {
    showToast(message, { type: 'warning', duration: 3500 });
  };

  const hideToast = () => {
    setToast((prev) => ({
      ...prev,
      visible: false,
      actionLabel: undefined,
      onAction: undefined,
    }));
  };

  return (
    <ToastContext.Provider
      value={{
        showToast,
        showError,
        showSuccess,
        showInfo,
        showWarning,
      }}
    >
      {children}
      <Toast
        message={toast.message}
        type={toast.type}
        visible={toast.visible}
        duration={toast.duration}
        actionLabel={toast.actionLabel}
        onAction={toast.onAction}
        onHide={hideToast}
      />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
