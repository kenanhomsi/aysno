import { useQueryClient, QueryKey } from '@tanstack/react-query';
import { createCompany, updateCompany, deleteCompany } from '../../services/companies';
import { queryKeys } from '../../queryKeys';
import { Company } from '../../types/database';
import { useMutationWithToast } from '../../hooks/useMutationWithToast';

type CompanyListPage = { data: Company[]; count: number | null; nextOffset?: number };

export function useCreateCompany() {
  const queryClient = useQueryClient();

  return useMutationWithToast({
    mutationFn: (company: Omit<Company, 'id' | 'created_at' | 'updated_at'>) =>
      createCompany(company),
    successMessage: 'تم إنشاء الشركة بنجاح',
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companies.lists() });
    },
  });
}

export function useUpdateCompany() {
  const queryClient = useQueryClient();

  return useMutationWithToast({
    mutationFn: ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<Omit<Company, 'id' | 'created_at'>>;
    }) => updateCompany(id, updates),
    successMessage: 'تم تحديث الشركة بنجاح',
    onMutate: async ({ id, updates }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.companies.lists() });
      const listKey = queryKeys.companies.lists();
      const snapshot = queryClient.getQueriesData<{ pages: CompanyListPage[]; pageParams: unknown[] }>({
        queryKey: listKey,
      });
      queryClient.setQueriesData<{ pages: CompanyListPage[]; pageParams: unknown[] }>(
        { queryKey: listKey },
        (old) => {
          if (!old?.pages) return old;
          return {
            ...old,
            pages: old.pages.map((p) => ({
              ...p,
              data: p.data.map((c) => (c.id === id ? ({ ...c, ...updates } as Company) : c)),
            })),
          };
        }
      );
      return { snapshot };
    },
    onError: (_, __, context) => {
      (context?.snapshot ?? []).forEach(([key, data]) => {
        queryClient.setQueryData(key as QueryKey, data);
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companies.lists() });
    },
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.companies.detail(data.id), data);
    },
  });
}

export function useDeleteCompany() {
  const queryClient = useQueryClient();

  return useMutationWithToast({
    mutationFn: (id: string) => deleteCompany(id),
    successMessage: 'تم حذف الشركة بنجاح',
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.companies.lists() });
      const listKey = queryKeys.companies.lists();
      const snapshot = queryClient.getQueriesData<{ pages: CompanyListPage[]; pageParams: unknown[] }>({
        queryKey: listKey,
      });
      queryClient.setQueriesData<{ pages: CompanyListPage[]; pageParams: unknown[] }>(
        { queryKey: listKey },
        (old) => {
          if (!old?.pages) return old;
          return {
            ...old,
            pages: old.pages.map((p) => ({
              ...p,
              data: p.data.filter((c) => c.id !== id),
              count: p.count != null ? Math.max(0, p.count - 1) : p.count,
            })),
          };
        }
      );
      return { snapshot };
    },
    onError: (_, __, context) => {
      (context?.snapshot ?? []).forEach(([key, data]) => {
        queryClient.setQueryData(key as QueryKey, data);
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.companies.lists() });
    },
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.companies.detail(id) });
    },
  });
}
