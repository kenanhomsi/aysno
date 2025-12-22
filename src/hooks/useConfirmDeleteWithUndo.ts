import { useToast } from '../context/ToastContext';
import { useDeleteConfirm } from '../context/DeleteConfirmContext';
import { useTranslation } from 'react-i18next';

type DeleteResult = { error?: Error | null } | void;

type ConfirmDeleteOptions = {
  confirmTitle?: string;
  confirmMessage: string;
  deleteAction: () => Promise<DeleteResult>;
  restoreAction?: () => Promise<DeleteResult>;
  successMessage?: string;
  undoSuccessMessage?: string;
  undoLabel?: string;
  cancelLabel?: string;
  confirmLabel?: string;
  onAfterDelete?: () => void | Promise<void>;
  onAfterRestore?: () => void | Promise<void>;
};

/**
 * Shared helper to show a confirmation dialog, perform the delete, and provide an Undo action.
 * It uses the global Toast system for success/error + Undo.
 */
export function useConfirmDeleteWithUndo() {
  const { t } = useTranslation();
  const { showError, showSuccess, showToast } = useToast();
  const { showDeleteConfirm } = useDeleteConfirm();

  const performDelete = async ({
    deleteAction,
    restoreAction,
    successMessage,
    undoSuccessMessage,
    undoLabel,
    onAfterDelete,
    onAfterRestore,
  }: ConfirmDeleteOptions) => {
    const { error } = ((await deleteAction()) as { error?: Error | null }) || {};
    if (error) {
      showError(error.message || t('common.deleteFailed') || 'Failed to delete');
      return;
    }

    await onAfterDelete?.();

    const resolvedSuccessMessage =
      successMessage ?? t('common.deleted') ?? 'Deleted successfully';
    const resolvedUndoSuccessMessage =
      undoSuccessMessage ?? t('common.restored') ?? 'Restored';
    const resolvedUndoLabel = undoLabel ?? t('common.undo') ?? 'Undo';

    if (restoreAction) {
      showToast(resolvedSuccessMessage, {
        type: 'success',
        duration: 5000,
        actionLabel: resolvedUndoLabel,
        onAction: async () => {
          const { error: restoreError } =
            ((await restoreAction()) as { error?: Error | null }) || {};
          if (restoreError) {
            showError(
              restoreError.message ||
                t('common.restoreFailed') ||
                'Failed to restore'
            );
            return;
          }
          await onAfterRestore?.();
          showSuccess(resolvedUndoSuccessMessage);
        },
      });
    } else {
      showSuccess(resolvedSuccessMessage);
    }
  };

  const confirmDeleteWithUndo = (options: ConfirmDeleteOptions) => {
    const { confirmMessage } = options;

    const confirmTitle =
      options.confirmTitle ?? t('common.delete') ?? 'Delete';
    const cancelLabel =
      options.cancelLabel ?? t('common.cancel') ?? 'Cancel';
    const confirmLabel =
      options.confirmLabel ?? t('common.delete') ?? 'Delete';

    showDeleteConfirm({
      title: confirmTitle,
      message: confirmMessage,
      confirmLabel,
      cancelLabel,
      onConfirm: () => performDelete(options),
    });
  };

  return { confirmDeleteWithUndo };
}

