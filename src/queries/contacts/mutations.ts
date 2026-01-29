import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createContact, updateContact, deleteContact } from '../../services/contacts';
import { queryKeys } from '../../queryKeys';
import { Contact } from '../../types/database';
import { useToast } from '../../context/ToastContext';
import { isRetryableError, getErrorMessage } from '../../utils/api/errorHandling';

/**
 * Hook to create a new contact
 */
export function useCreateContact() {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  
  return useMutation({
    mutationFn: (contact: Omit<Contact, 'id' | 'created_at' | 'updated_at'>) => 
      createContact(contact),
    onSuccess: (data) => {
      // Invalidate all contact queries to refetch
      queryClient.invalidateQueries({ queryKey: queryKeys.contacts.all });
      // Also invalidate company-specific contacts if applicable
      if (data.company_id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.contacts.byCompany(data.company_id) });
      }
      showSuccess('تم إنشاء جهة الاتصال بنجاح');
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      if (isRetryableError(error)) {
        showError('انقطع الاتصال، يرجى المحاولة مرة أخرى');
      } else {
        showError(message);
      }
    },
  });
}

/**
 * Hook to update an existing contact
 */
export function useUpdateContact() {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Omit<Contact, 'id' | 'created_at'>> }) =>
      updateContact(id, updates),
    onSuccess: (data) => {
      // Invalidate all contact queries
      queryClient.invalidateQueries({ queryKey: queryKeys.contacts.all });
      // Update the specific contact in cache
      queryClient.setQueryData(queryKeys.contacts.detail(data.id), data);
      // Also invalidate company-specific contacts if applicable
      if (data.company_id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.contacts.byCompany(data.company_id) });
      }
      showSuccess('تم تحديث جهة الاتصال بنجاح');
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      if (isRetryableError(error)) {
        showError('انقطع الاتصال، يرجى المحاولة مرة أخرى');
      } else {
        showError(message);
      }
    },
  });
}

/**
 * Hook to delete a contact
 */
export function useDeleteContact() {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  
  return useMutation({
    mutationFn: (id: string) => deleteContact(id),
    onSuccess: (_, id) => {
      // Invalidate all contact queries
      queryClient.invalidateQueries({ queryKey: queryKeys.contacts.all });
      // Remove the specific contact from cache
      queryClient.removeQueries({ queryKey: queryKeys.contacts.detail(id) });
      showSuccess('تم حذف جهة الاتصال بنجاح');
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      if (isRetryableError(error)) {
        showError('انقطع الاتصال، يرجى المحاولة مرة أخرى');
      } else {
        showError(message);
      }
    },
  });
}
