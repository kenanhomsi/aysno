import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createProduct, updateProduct, deleteProduct } from '../../services/products';
import { queryKeys } from '../../queryKeys';
import { Product } from '../../types/database';
import { useToast } from '../../context/ToastContext';
import { isRetryableError, getErrorMessage } from '../../utils/api/errorHandling';

/**
 * Hook to create a new product
 */
export function useCreateProduct() {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  
  return useMutation({
    mutationFn: (product: Omit<Product, 'id' | 'created_at' | 'updated_at'>) => 
      createProduct(product),
    onSuccess: () => {
      // Invalidate all product queries to refetch
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      showSuccess('تم إنشاء المنتج بنجاح');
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
 * Hook to update an existing product
 */
export function useUpdateProduct() {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Omit<Product, 'id' | 'created_at'>> }) =>
      updateProduct(id, updates),
    onSuccess: (data) => {
      // Invalidate all product queries
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      // Update the specific product in cache
      queryClient.setQueryData(queryKeys.products.detail(data.id), data);
      showSuccess('تم تحديث المنتج بنجاح');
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
 * Hook to delete a product (soft delete)
 */
export function useDeleteProduct() {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  
  return useMutation({
    mutationFn: (id: string) => deleteProduct(id),
    onSuccess: (_, id) => {
      // Invalidate all product queries
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      // Remove the specific product from cache
      queryClient.removeQueries({ queryKey: queryKeys.products.detail(id) });
      showSuccess('تم حذف المنتج بنجاح');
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
