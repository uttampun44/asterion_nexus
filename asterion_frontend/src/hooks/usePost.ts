import { useMutation } from "@tanstack/react-query"
import { api } from "@/api/client"

export function usePost<TData = unknown, TResponse = unknown>(url: string) {
  return useMutation<TResponse, Error, TData>({
    mutationFn: async (data: TData) => {
      const response = await api.post<TResponse>(url, data)
      return response.data
    },
  })
}
