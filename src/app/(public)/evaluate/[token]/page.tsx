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
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">📋</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Employee Performance Evaluation</h1>
          <p className="text-gray-500 text-sm mt-1">Please fill in the form honestly and completely.</p>
        </div>
        <EvaluationFormWrapper token={token} />
      </div>
    </div>
  )
}