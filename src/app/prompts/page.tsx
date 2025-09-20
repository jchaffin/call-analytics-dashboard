"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import dynamic from 'next/dynamic';

// Dynamically import Monaco Editor to avoid SSR issues
const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { 
  ssr: false,
  loading: () => <div className="w-full h-96 bg-gray-50 animate-pulse rounded border"></div>
});

export default function PromptsPage() {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState<'schema' | 'prompt'>('schema');
  const [schema, setSchema] = useState('');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadCurrentConfig();
  }, []);

  const loadCurrentConfig = async () => {
    try {
      setLoading(true);
      const [schemaRes, promptRes] = await Promise.all([
        fetch('/api/schema'),
        fetch('/api/prompts')
      ]);
      
      if (schemaRes.ok) {
        const schemaData = await schemaRes.json();
        setSchema(JSON.stringify(schemaData, null, 2));
      }
      
      if (promptRes.ok) {
        const promptData = await promptRes.json();
        setPrompt(promptData.prompt || '');
      }
    } catch (err) {
      console.error('Failed to load config:', err);
      setMessage({ type: 'error', text: 'Failed to load current configuration' });
    } finally {
      setLoading(false);
    }
  };

  const validateJSON = (jsonString: string): boolean => {
    try {
      JSON.parse(jsonString);
      return true;
    } catch {
      return false;
    }
  };

  const saveConfig = async () => {
    try {
      setSaving(true);
      setMessage(null);

      if (activeTab === 'schema') {
        // Validate JSON schema
        if (!validateJSON(schema)) {
          throw new Error('Invalid JSON schema format');
        }
        
        const response = await fetch('/api/schema', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ schema: JSON.parse(schema) })
        });
        
        if (!response.ok) {
          throw new Error('Failed to save schema');
        }
        
        setMessage({ type: 'success', text: 'Schema saved successfully' });
      } else if (activeTab === 'prompt') {
        const response = await fetch('/api/prompts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt })
        });
        
        if (!response.ok) {
          throw new Error('Failed to save prompt');
        }
        
        setMessage({ type: 'success', text: 'Prompt saved successfully' });
      }
    } catch (err) {
      console.error('Save error:', err);
      setMessage({ 
        type: 'error', 
        text: err instanceof Error ? err.message : 'Failed to save configuration' 
      });
    } finally {
      setSaving(false);
    }
  };

  const resetToDefault = async () => {
    if (!confirm('Reset to default configuration? This will overwrite your changes.')) {
      return;
    }

    try {
      const response = await fetch(`/api/${activeTab}`, { method: 'DELETE' });
      if (response.ok) {
        await loadCurrentConfig();
        setMessage({ type: 'success', text: 'Reset to default successfully' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to reset to default' });
    }
  };

  if (!session) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="text-center py-12">
          <p className="text-gray-500">Please sign in to access prompt configuration.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-[var(--foreground)]">Prompt Configuration</h1>
        <p className="text-[var(--muted-foreground)] mt-1">
          Customize the schema and prompts used for call analytics
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-[var(--border)] mb-6">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab('schema')}
            className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'schema'
                ? 'border-[var(--primary)] text-[var(--primary)]'
                : 'border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-gray-300'
            }`}
          >
            JSON Schema
          </button>
          <button
            onClick={() => setActiveTab('prompt')}
            className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'prompt'
                ? 'border-[var(--primary)] text-[var(--primary)]'
                : 'border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-gray-300'
            }`}
          >
            System Prompt
          </button>
        </nav>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--primary)]"></div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Editor */}
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-[var(--foreground)]">
                {activeTab === 'schema' ? 'PostCallAnalytics JSON Schema' : 'System Prompt Template'}
              </h3>
              <div className="flex gap-2">
                <button
                  onClick={resetToDefault}
                  className="px-4 py-2 text-sm border rounded-lg font-medium transition-colors"
                >
                  Reset to Default
                </button>
                <button
                  onClick={saveConfig}
                  disabled={saving}
                  className="px-4 py-2 text-sm border rounded-lg font-medium transition-colors"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>

            {activeTab === 'schema' ? (
              <div>
                <MonacoEditor
                  height="400px"
                  language="json"
                  value={schema}
                  onChange={(value) => setSchema(value || '')}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    lineNumbers: 'on',
                    roundedSelection: false,
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    formatOnPaste: true,
                    formatOnType: true
                  }}
                />
                {/* Fallback textarea if Monaco fails to load */}
                {!schema && (
                  <textarea
                    value={schema}
                    onChange={(e) => setSchema(e.target.value)}
                    className="w-full h-96 p-3 border border-[var(--border)] rounded font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent mt-4"
                    placeholder="Loading schema... If this persists, the JSON schema will appear here"
                  />
                )}
              </div>
            ) : (
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full h-96 p-3 border border-[var(--border)] rounded font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent"
                placeholder="Enter system prompt template..."
              />
            )}
          </div>

          {/* Help Text */}
          <div className="bg-[var(--accent)] border border-[var(--border)] rounded-lg p-4">
            <h4 className="font-medium text-[var(--foreground)] mb-2">
              {activeTab === 'schema' ? 'Schema Editor Help' : 'Prompt Editor Help'}
            </h4>
            <div className="text-sm text-[var(--muted-foreground)] space-y-1">
              {activeTab === 'schema' ? (
                <>
                  <p>• Modify the JSON Schema that defines the structure of call analytics</p>
                  <p>• Add custom fields, change validation rules, or update field types</p>
                  <p>• Schema changes will automatically update the LLM prompt instructions</p>
                  <p>• Use valid JSON Schema draft 2020-12 format</p>
                </>
              ) : (
                <>
                  <p>• Customize the system prompt sent to the LLM for call analysis</p>
                  <p>• Use {`{brand}`} placeholder for dynamic brand insertion</p>
                  <p>• Include specific instructions for your use case</p>
                  <p>• Prompt will be combined with schema instructions automatically</p>
                </>
              )}
            </div>
          </div>

          {/* Status Message */}
          {message && (
            <div className={`p-3 rounded-lg border ${
              message.type === 'success' 
                ? 'bg-green-50 border-green-200 text-green-700'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}>
              {message.text}
            </div>
          )}
        </div>
      )}
    </div>
  );
}