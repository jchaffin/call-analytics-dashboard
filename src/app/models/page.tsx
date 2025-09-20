'use client'

import { useState } from 'react'
import UploadTranscript, { TranscriptData } from '@/components/UploadTranscript'

interface ModelResult {
  provider: string
  model: string
  qa_scores: {
    understanding: number
    resolution: number
    policy_adherence: number
    escalation_quality: number
    empathy: number
    guidance_provided: number
  }
  runtime_ms?: number
  error?: string
}

export default function ModelsPage() {
  const [results, setResults] = useState<ModelResult[]>([])
  const [loading, setLoading] = useState(false)
  const [uploadedTranscript, setUploadedTranscript] = useState<TranscriptData | null>(null)

  const handleTranscriptUpload = async (transcriptData: TranscriptData) => {
    setLoading(true)
    setUploadedTranscript(transcriptData)
    setResults([])

    try {
      // Run analysis with all available models
      const models = [
        { provider: 'openai', model: 'gpt-4o-mini' },
        { provider: 'anthropic', model: 'claude-3-5-sonnet-20241022' },
        { provider: 'mistral', model: 'mistral-large-latest' },
        { provider: 'gemini', model: 'gemini-1.5-pro' },
        { provider: 'qwen', model: 'qwen2.5-72b-instruct' }
      ]

      const analysisPromises = models.map(async ({ provider, model }) => {
        try {
          const startTime = Date.now()
          const response = await fetch('/api/compare-models', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              ...transcriptData,
              provider,
              model
            }),
          })

          const runtime_ms = Date.now() - startTime

          if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`API error: ${response.status} - ${errorText}`)
          }

          const analysis = await response.json()
          return {
            provider,
            model,
            qa_scores: analysis.qa_scores,
            runtime_ms,
          }
        } catch (error) {
          return {
            provider,
            model,
            qa_scores: {
              understanding: 0,
              resolution: 0,
              policy_adherence: 0,
              escalation_quality: 0,
              empathy: 0,
              guidance_provided: 0,
            },
            runtime_ms: 0,
            error: error instanceof Error ? error.message : 'Unknown error',
          }
        }
      })

      const analysisResults = await Promise.all(analysisPromises)
      setResults(analysisResults)
    } catch (error) {
      console.error('Error running model comparison:', error)
      alert('Failed to run model comparison. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const formatScore = (score: number) => {
    return score.toFixed(2)
  }

  const getScoreColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600'
    if (score >= 0.6) return 'text-yellow-600'
    return 'text-red-600'
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Models</h1>

        {/* Instructions Section */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-8 mb-8">
          <div className="flex items-center mb-6">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center mr-3">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-gray-900">Model Comparison Guide</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-blue-600 font-bold text-lg">1</span>
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Upload Transcript</h3>
              <p className="text-sm text-gray-600">Select a JSON transcript file or paste transcript data to begin analysis</p>
            </div>

            <div className="text-center">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-green-600 font-bold text-lg">2</span>
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">AI Analysis</h3>
              <p className="text-sm text-gray-600">Multiple AI models process your transcript simultaneously for comprehensive evaluation</p>
            </div>

            <div className="text-center">
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-purple-600 font-bold text-lg">3</span>
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Compare Results</h3>
              <p className="text-sm text-gray-600">View detailed comparison of QA scores, performance metrics, and model capabilities</p>
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <h4 className="font-medium text-gray-900 mb-3 flex items-center">
              <svg className="w-4 h-4 text-gray-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              Available AI Models
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-sm text-gray-600">
              <div className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                OpenAI GPT-4o-mini
              </div>
              <div className="flex items-center">
                <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                Anthropic Claude 3.5 Sonnet
              </div>
              <div className="flex items-center">
                <div className="w-2 h-2 bg-orange-500 rounded-full mr-2"></div>
                Mistral Large
              </div>
              <div className="flex items-center">
                <div className="w-2 h-2 bg-red-500 rounded-full mr-2"></div>
                Google Gemini 1.5 Pro
              </div>
              <div className="flex items-center">
                <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                Qwen 2.5 72B
              </div>
            </div>
          </div>
        </div>

        <div className="mb-8">
          <UploadTranscript onUpload={handleTranscriptUpload} />
        </div>

        {loading && (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Running analysis across all models...</p>
          </div>
        )}

        {results.length > 0 && (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Model Comparison Results</h2>
              <p className="text-sm text-gray-600 mt-1">
                Analysis of transcript: {uploadedTranscript?.call_id}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Model
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Understanding
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Resolution
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Policy
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Escalation
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Empathy
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Guidance
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Runtime (ms)
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {results.map((result, index) => (
                    <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        <div>
                          <div className="font-semibold">{result.provider}</div>
                          <div className="text-xs text-gray-500">{result.model}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={getScoreColor(result.qa_scores.understanding)}>
                          {formatScore(result.qa_scores.understanding)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={getScoreColor(result.qa_scores.resolution)}>
                          {formatScore(result.qa_scores.resolution)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={getScoreColor(result.qa_scores.policy_adherence)}>
                          {formatScore(result.qa_scores.policy_adherence)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={getScoreColor(result.qa_scores.escalation_quality)}>
                          {formatScore(result.qa_scores.escalation_quality)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={getScoreColor(result.qa_scores.empathy)}>
                          {formatScore(result.qa_scores.empathy)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={getScoreColor(result.qa_scores.guidance_provided)}>
                          {formatScore(result.qa_scores.guidance_provided)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {result.runtime_ms ? `${result.runtime_ms}ms` : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {result.error ? (
                          <span className="text-red-600 text-xs">Error</span>
                        ) : (
                          <span className="text-green-600 text-xs">Success</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!loading && results.length === 0 && uploadedTranscript && (
          <div className="text-center py-8 text-gray-500">
            No results to display. Upload a transcript to see model comparisons.
          </div>
        )}
      </div>
    </div>
  )
}
