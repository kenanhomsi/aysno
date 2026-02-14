import { useQueryClient, QueryKey } from '@tanstack/react-query';
import { createActivity, updateActivity, deleteActivity } from '../../services/activities';
import { queryKeys } from '../../queryKeys';
import { Activity } from '../../types/database';
import { useMutationWithToast } from '../../hooks/useMutationWithToast';

type ActivityListPage = { data: Activity[]; count: number | null; nextOffset?: number };

export function useCreateActivity() {
  const queryClient = useQueryClient();

  return useMutationWithToast({
    mutationFn: (activity: Omit<Activity, 'id' | 'created_at' | 'updated_at'>) =>
      createActivity(activity),
    successMessage: 'تم إنشاء النشاط بنجاح',
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.activities.lists() });
    },
  });
}

export function useUpdateActivity() {
  const queryClient = useQueryClient();

  return useMutationWithToast({
    mutationFn: ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<Omit<Activity, 'id' | 'created_at'>>;
    }) => updateActivity(id, updates),
    successMessage: 'تم تحديث النشاط بنجاح',
    onMutate: async ({ id, updates }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.activities.lists() });
      const listKey = queryKeys.activities.lists();
      const snapshot = queryClient.getQueriesData<{ pages: ActivityListPage[]; pageParams: unknown[] }>({
        queryKey: listKey,
      });
      queryClient.setQueriesData<{ pages: ActivityListPage[]; pageParams: unknown[] }>(
        { queryKey: listKey },
        (old) => {
          if (!old?.pages) return old;
          return {
            ...old,
            pages: old.pages.map((p) => ({
              ...p,
              data: p.data.map((a) => (a.id === id ? ({ ...a, ...updates } as Activity) : a)),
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
      queryClient.invalidateQueries({ queryKey: queryKeys.activities.lists() });
    },
  });
}

export function useDeleteActivity() {
  const queryClient = useQueryClient();

  return useMutationWithToast({
    mutationFn: (id: string) => deleteActivity(id),
    successMessage: 'تم حذف النشاط بنجاح',
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.activities.lists() });
      const listKey = queryKeys.activities.lists();
      const snapshot = queryClient.getQueriesData<{ pages: ActivityListPage[]; pageParams: unknown[] }>({
        queryKey: listKey,
      });
      queryClient.setQueriesData<{ pages: ActivityListPage[]; pageParams: unknown[] }>(
        { queryKey: listKey },
        (old) => {
          if (!old?.pages) return old;
          return {
            ...old,
            pages: old.pages.map((p) => ({
              ...p,
              data: p.data.filter((a) => a.id !== id),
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
      queryClient.invalidateQueries({ queryKey: queryKeys.activities.lists() });
    },
  });
}
