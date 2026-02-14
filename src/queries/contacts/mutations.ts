import { useQueryClient, QueryKey } from '@tanstack/react-query';
import { createContact, updateContact, deleteContact } from '../../services/contacts';
import { queryKeys } from '../../queryKeys';
import { Contact } from '../../types/database';
import { useMutationWithToast } from '../../hooks/useMutationWithToast';

type ContactListPage = { data: Contact[]; count: number | null; nextOffset?: number };

export function useCreateContact() {
  const queryClient = useQueryClient();

  return useMutationWithToast({
    mutationFn: (contact: Omit<Contact, 'id' | 'created_at' | 'updated_at'>) =>
      createContact(contact),
    successMessage: 'تم إنشاء جهة الاتصال بنجاح',
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.contacts.lists() });
      if (data.company_id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.contacts.byCompany(data.company_id) });
      }
    },
  });
}

export function useUpdateContact() {
  const queryClient = useQueryClient();

  return useMutationWithToast({
    mutationFn: ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<Omit<Contact, 'id' | 'created_at'>>;
    }) => updateContact(id, updates),
    successMessage: 'تم تحديث جهة الاتصال بنجاح',
    onMutate: async ({ id, updates }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.contacts.lists() });
      const listKey = queryKeys.contacts.lists();
      const snapshot = queryClient.getQueriesData<{ pages: ContactListPage[]; pageParams: unknown[] }>({
        queryKey: listKey,
      });
      queryClient.setQueriesData<{ pages: ContactListPage[]; pageParams: unknown[] }>(
        { queryKey: listKey },
        (old) => {
          if (!old?.pages) return old;
          return {
            ...old,
            pages: old.pages.map((p) => ({
              ...p,
              data: p.data.map((c) => (c.id === id ? { ...c, ...updates } as Contact : c)),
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
      queryClient.invalidateQueries({ queryKey: queryKeys.contacts.lists() });
    },
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.contacts.detail(data.id), data);
      if (data.company_id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.contacts.byCompany(data.company_id) });
      }
    },
  });
}

export function useDeleteContact() {
  const queryClient = useQueryClient();

  return useMutationWithToast({
    mutationFn: (id: string) => deleteContact(id),
    successMessage: 'تم حذف جهة الاتصال بنجاح',
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.contacts.lists() });
      const listKey = queryKeys.contacts.lists();
      const snapshot = queryClient.getQueriesData<{ pages: ContactListPage[]; pageParams: unknown[] }>({
        queryKey: listKey,
      });
      queryClient.setQueriesData<{ pages: ContactListPage[]; pageParams: unknown[] }>(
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
      queryClient.invalidateQueries({ queryKey: queryKeys.contacts.lists() });
    },
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.contacts.detail(id) });
    },
  });
}
