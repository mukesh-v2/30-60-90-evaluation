import EvaluationFormWrapper from '@/components/evaluations/EvaluationFormWrapper'

export default async function EvaluatePage({
  params,
}: {
  params: Promise<{ token: string }>   // ← typed as Promise
}) {
  const { token } = await params        // ← awaited first

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4">
        <div className="text-center mb-8">
        </div>
        <EvaluationFormWrapper token={token} />
      </div>
    </div>
  )
}