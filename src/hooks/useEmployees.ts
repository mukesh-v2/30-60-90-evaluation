import useSWR from 'swr'
import { IEmployee } from '@/types/employee'

const fetcher = (url: string) => fetch(url).then(r => r.json())

export function useEmployees() {
  const { data, error, isLoading, mutate } = useSWR<{ employees: IEmployee[] }>('/api/employees', fetcher)
  return { employees: data?.employees ?? [], error, isLoading, mutate }
}