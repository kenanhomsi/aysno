import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createCompany, updateCompany, deleteCompany } from '../../services/companies';
import { queryKeys } from '../../queryKeys';
import { Company } from '../../types/database';
import { useToast } from '../../context/ToastContext';
import { isRetryableError, getErrorMessage } from '../../utils/api/errorHandling';

/**
 * Hook to create a new company
 */
export function useCreateCompany() {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  
  return useMutation({
    mutationFn: (company: Omit<Company, 'id' | 'created_at' | 'updated_at'>) => 
      createCompany(company),
    onSuccess: () => {
      // Invalidate all company queries to refetch
      queryClient.invalidateQueries({ queryKey: queryKeys.companies.all });
      showSuccess('تم إنشاء الشركة بنجاح');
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
 * Hook to update an existing company
 */
export function useUpdateCompany() {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Omit<Company, 'id' | 'created_at'>> }) =>
      updateCompany(id, updates),
    onSuccess: (data) => {
      // Invalidate all company queries
      queryClient.invalidateQueries({ queryKey: queryKeys.companies.all });
      // Update the specific company in cache
      queryClient.setQueryData(queryKeys.companies.detail(data.id), data);
      showSuccess('تم تحديث الشركة بنجاح');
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
 * Hook to delete a company
 */
export function useDeleteCompany() {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  
  return useMutation({
    mutationFn: (id: string) => deleteCompany(id),
    onSuccess: (_, id) => {
      // Invalidate all company queries
      queryClient.invalidateQueries({ queryKey: queryKeys.companies.all });
      // Remove the specific company from cache
      queryClient.removeQueries({ queryKey: queryKeys.companies.detail(id) });
      showSuccess('تم حذف الشركة بنجاح');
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
