import { useMutation, UseMutationOptions, MutationFunction } from '@tanstack/react-query';
import { useToast } from '../context/ToastContext';
import { isRetryableError, getErrorMessage } from '../utils/api/errorHandling';

const RETRY_MESSAGE = 'انقطع الاتصال، يرجى المحاولة مرة أخرى';

export interface UseMutationWithToastOptions<TData, TError, TVariables, TContext>
  extends Omit<UseMutationOptions<TData, TError, TVariables, TContext>, 'onSuccess' | 'onError'> {
  mutationFn: MutationFunction<TData, TVariables>;
  successMessage: string;
  onSuccess?: (data: TData, variables: TVariables, context: TContext | undefined) => void;
  onError?: (error: TError) => void;
  getErrorMessage?: (error: TError) => string;
}

export function useMutationWithToast<
  TData = unknown,
  TError = Error,
  TVariables = void,
  TContext = unknown,
>(options: UseMutationWithToastOptions<TData, TError, TVariables, TContext>) {
  const { showSuccess, showError } = useToast();
  const {
    mutationFn,
    successMessage,
    onSuccess: userOnSuccess,
    onError: userOnError,
    getErrorMessage: customGetErrorMessage,
    ...rest
  } = options;

  return useMutation<TData, TError, TVariables, TContext>({
    ...rest,
    mutationFn,
    onSuccess: (data, variables, context) => {
      showSuccess(successMessage);
      userOnSuccess?.(data, variables, context);
    },
    onError: (error) => {
      const message =
        customGetErrorMessage?.(error) ??
        (isRetryableError(error) ? RETRY_MESSAGE : getErrorMessage(error));
      showError(message);
      userOnError?.(error);
    },
  });
}
