import React, { createContext, useContext, useState, ReactNode } from 'react';
import DeleteConfirmDialog from '../components/DeleteConfirmDialog';
import { useTranslation } from 'react-i18next';

type DeleteConfirmOptions = {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void | Promise<void>;
};

type DeleteConfirmState = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void | Promise<void>;
  loading: boolean;
};

interface DeleteConfirmContextType {
  showDeleteConfirm: (options: DeleteConfirmOptions) => void;
}

const DeleteConfirmContext = createContext<DeleteConfirmContextType | undefined>(undefined);

export function DeleteConfirmProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();

  const makeInitialState = (): DeleteConfirmState => ({
    visible: false,
    title: '',
    message: '',
    confirmLabel: t('common.delete') || 'Delete',
    cancelLabel: t('common.cancel') || 'Cancel',
    onConfirm: () => { },
    loading: false,
  });

  const [dialogState, setDialogState] = useState<DeleteConfirmState>(makeInitialState);

  const showDeleteConfirm = (options: DeleteConfirmOptions) => {
    setDialogState({
      visible: true,
      title: options.title,
      message: options.message,
      confirmLabel: options.confirmLabel,
      cancelLabel: options.cancelLabel,
      onConfirm: options.onConfirm,
      loading: false,
    });
  };

  const handleConfirm = async () => {
    setDialogState((prev) => ({ ...prev, loading: true }));
    try {
      await dialogState.onConfirm();
    } finally {
      setDialogState(makeInitialState());
    }
  };

  const handleCancel = () => {
    setDialogState(makeInitialState());
  };

  return (
    <DeleteConfirmContext.Provider value={{ showDeleteConfirm }}>
      {children}
      <DeleteConfirmDialog
        visible={dialogState.visible}
        title={dialogState.title}
        message={dialogState.message}
        confirmLabel={dialogState.confirmLabel}
        cancelLabel={dialogState.cancelLabel}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
        loading={dialogState.loading}
      />
    </DeleteConfirmContext.Provider>
  );
}

export function useDeleteConfirm() {
  const context = useContext(DeleteConfirmContext);
  if (context === undefined) {
    throw new Error('useDeleteConfirm must be used within a DeleteConfirmProvider');
  }
  return context;
}
