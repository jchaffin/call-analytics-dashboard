'use client'

import { useState } from 'react'

interface ModelInfo {
  provider: string
  name: string
  description: string
  defaultModel: string
  capabilities: string[]
  strengths: string[]
  cost: string
  context: string
  logo: string
}

const models: ModelInfo[] = [
  {
    provider: 'OpenAI',
    name: 'GPT-4o Mini',
    description: 'Fast and efficient model for general tasks',
    defaultModel: 'gpt-4o-mini',
    capabilities: ['Text Analysis', 'JSON Output', 'Code Generation', 'Reasoning'],
    strengths: ['Speed', 'Cost-effective', 'Reliable JSON', 'Good for QA'],
    cost: '~$0.15/1K tokens',
    context: '128K tokens',
    logo: '🔵'
  },
  {
    provider: 'Anthropic',
    name: 'Claude 3.5 Sonnet',
    description: 'Advanced reasoning and analysis capabilities',
    defaultModel: 'claude-3-5-sonnet-20241022',
    capabilities: ['Advanced Reasoning', 'Long Context', 'Safety', 'Analysis'],
    strengths: ['Safety', 'Long context', 'Reasoning', 'Helpful responses'],
    cost: '~$3/1M tokens',
    context: '200K tokens',
    logo: '🟣'
  },
  {
    provider: 'Mistral',
    name: 'Mistral Large',
    description: 'Powerful open-source model with strong performance',
    defaultModel: 'mistral-large-latest',
    capabilities: ['Code', 'Math', 'Analysis', 'Multilingual'],
    strengths: ['Code generation', 'Mathematics', 'Efficiency', 'Multilingual'],
    cost: '~$2/1M tokens',
    context: '128K tokens',
    logo: '🟠'
  },
  {
    provider: 'Google',
    name: 'Gemini 1.5 Pro',
    description: 'Google\'s multimodal model with strong reasoning',
    defaultModel: 'gemini-1.5-pro',
    capabilities: ['Multimodal', 'Reasoning', 'Analysis', 'Code'],
    strengths: ['Multimodal input', 'Reasoning', 'Code generation', 'Integration'],
    cost: '~$1.25/1M tokens',
    context: '2M tokens',
    logo: '🔴'
  },
  {
    provider: 'Qwen',
    name: 'Qwen 2.5 72B',
    description: 'Large open-source model via OpenRouter',
    defaultModel: 'qwen2.5-72b-instruct',
    capabilities: ['Code', 'Math', 'Analysis', 'Multilingual'],
    strengths: ['Large context', 'Multilingual', 'Code', 'Mathematics'],
    cost: '~$0.45/1M tokens',
    context: '128K tokens',
    logo: '🟢'
  }
]

export default function ModelOverview() {
  const [selectedModel, setSelectedModel] = useState<ModelInfo | null>(null)

  return (
    <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-[var(--foreground)] mb-2">
          AI Model Overview
        </h2>
        <p className="text-[var(--muted-foreground)]">
          Explore the AI models available for call analysis and their capabilities
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {models.map((model) => (
          <div
            key={model.provider}
            className="bg-[var(--muted)] rounded-lg p-4 cursor-pointer transition-all hover:bg-[var(--muted)]/80 hover:shadow-md"
            onClick={() => setSelectedModel(selectedModel?.provider === model.provider ? null : model)}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <span className="text-2xl">{model.logo}</span>
                <h3 className="font-semibold text-[var(--foreground)]">{model.name}</h3>
              </div>
              <span className="text-xs text-[var(--primary)] bg-[var(--primary)]/10 px-2 py-1 rounded">
                {model.provider}
              </span>
            </div>

            <p className="text-sm text-[var(--muted-foreground)] mb-3">
              {model.description}
            </p>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--muted-foreground)]">Cost:</span>
                <span className="font-medium text-[var(--foreground)]">{model.cost}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted-foreground)]">Context:</span>
                <span className="font-medium text-[var(--foreground)]">{model.context}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {selectedModel && (
        <div className="mt-8 bg-[var(--accent)] rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <span className="text-3xl">{selectedModel.logo}</span>
              <div>
                <h3 className="text-xl font-bold text-[var(--foreground)]">
                  {selectedModel.name}
                </h3>
                <p className="text-[var(--muted-foreground)]">
                  {selectedModel.provider} • Default: {selectedModel.defaultModel}
                </p>
              </div>
            </div>
            <button
              onClick={() => setSelectedModel(null)}
              className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] text-xl"
            >
              ×
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold text-[var(--foreground)] mb-3">Capabilities</h4>
              <ul className="space-y-1">
                {selectedModel.capabilities.map((capability) => (
                  <li key={capability} className="flex items-center text-sm text-[var(--muted-foreground)]">
                    <span className="text-[var(--success)] mr-2">✓</span>
                    {capability}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-[var(--foreground)] mb-3">Strengths</h4>
              <ul className="space-y-1">
                {selectedModel.strengths.map((strength) => (
                  <li key={strength} className="flex items-center text-sm text-[var(--muted-foreground)]">
                    <span className="text-[var(--primary)] mr-2">★</span>
                    {strength}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
            <div className="bg-[var(--background)] rounded p-3">
              <div className="text-[var(--muted-foreground)]">Cost per 1K tokens</div>
              <div className="font-semibold text-[var(--foreground)]">{selectedModel.cost}</div>
            </div>
            <div className="bg-[var(--background)] rounded p-3">
              <div className="text-[var(--muted-foreground)]">Context Window</div>
              <div className="font-semibold text-[var(--foreground)]">{selectedModel.context}</div>
            </div>
          </div>
        </div>
      )}

      <div className="mt-8 p-4 bg-[var(--warning)]/10 border border-[var(--warning)]/20 rounded-lg">
        <h4 className="font-semibold text-[var(--warning-foreground)] mb-2">
          💡 Model Selection Tips
        </h4>
        <ul className="text-sm text-[var(--warning-foreground)] space-y-1">
          <li>• Use <strong>GPT-4o Mini</strong> for cost-effective, fast analysis</li>
          <li>• Use <strong>Claude 3.5 Sonnet</strong> for complex reasoning and safety-focused tasks</li>
          <li>• Use <strong>Gemini 1.5 Pro</strong> for long documents or multimodal content</li>
          <li>• Use <strong>Mistral Large</strong> for code-heavy analysis</li>
          <li>• Use <strong>Qwen 2.5</strong> for multilingual content</li>
        </ul>
      </div>
    </div>
  )
}
