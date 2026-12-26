import { useMutation } from "@tanstack/react-query"
import { api } from "@/api/client"

export function usePost<TData = unknown, TResponse = unknown>(
  url: string | ((data: TData) => string),
) {
  return useMutation<TResponse, Error, TData>({
    mutationFn: async (data: TData) => {
      const endpoint = typeof url === "function" ? url(data) : url
      const response = await api.post<TResponse>(endpoint, data)
      return response.data
    },
  })
}
