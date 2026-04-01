import useSWR from 'swr'
import { IEvaluation } from '@/types/evaluation'

const fetcher = (url: string) => fetch(url).then(r => r.json())

export function useEvaluation(token: string) {
  const { data, error, isLoading } = useSWR<{ evaluation: IEvaluation; employee: any }>
    (token ? `/api/evaluations/${token}` : null, fetcher)
  return { evaluation: data?.evaluation, employee: data?.employee, error, isLoading }
}