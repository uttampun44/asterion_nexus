import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { api } from '@/api/client'

export function useGet<TResponse = unknown>(url: string) {
  return useQuery<TResponse, Error>({
    queryKey: [url],
    placeholderData: keepPreviousData,
    retry: (failureCount, error) => {
      if (isAxiosError(error) && error.response?.status === 401) {
        return false
      }

      return failureCount < 3
    },
    queryFn: async () => {
      const response = await api.get<TResponse>(url)
      return response.data
    },
  })
}