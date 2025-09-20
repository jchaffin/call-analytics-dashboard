import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

interface NotebookCell {
  cell_type: 'markdown' | 'code' | 'raw'
  source: string[]
  metadata?: any
  outputs?: any[]
}

interface Notebook {
  cells: NotebookCell[]
  metadata: any
  nbformat: number
  nbformat_minor: number
}

function convertNotebookToMarkdown(notebook: Notebook): string {
  let markdown = ''

  notebook.cells.forEach((cell, index) => {
    if (cell.cell_type === 'markdown') {
      // Join the source lines and add to markdown
      markdown += cell.source.join('') + '\n\n'
    } else if (cell.cell_type === 'code') {
      // Add code block with syntax highlighting
      const code = cell.source.join('').trim()
      if (code) {
        markdown += '```python\n' + code + '\n```\n\n'
      }

      // Add any outputs (simplified)
      if (cell.outputs && cell.outputs.length > 0) {
        cell.outputs.forEach(output => {
          if (output.output_type === 'stream' && output.text) {
            const text = Array.isArray(output.text) ? output.text.join('') : output.text
            markdown += '```\n' + text + '\n```\n\n'
          } else if (output.output_type === 'execute_result' && output.data) {
            if (output.data['text/plain']) {
              const text = Array.isArray(output.data['text/plain'])
                ? output.data['text/plain'].join('')
                : output.data['text/plain']
              markdown += '```\n' + text + '\n```\n\n'
            }
          }
        })
      }
    } else if (cell.cell_type === 'raw') {
      // Raw cells as plain text
      markdown += cell.source.join('') + '\n\n'
    }
  })

  return markdown.trim()
}

export async function GET(request: NextRequest) {
  try {
    const notebookPath = path.join(process.cwd(), 'public/report.ipynb')

    // Check if the notebook file exists
    if (!fs.existsSync(notebookPath)) {
      return NextResponse.json(
        { error: 'Notebook not found' },
        { status: 404 }
      )
    }

    // Read the notebook file
    const notebookContent = fs.readFileSync(notebookPath, 'utf-8')

    // Parse the JSON to validate it's a proper notebook
    const notebook: Notebook = JSON.parse(notebookContent)

    // Convert to markdown
    const markdown = convertNotebookToMarkdown(notebook)

    // Return the markdown with appropriate headers
    return new NextResponse(markdown, {
      headers: {
        'Content-Type': 'text/markdown',
        'Content-Disposition': 'inline; filename="report.md"',
        'Cache-Control': 'public, max-age=300', // Cache for 5 minutes
      },
    })
  } catch (error) {
    console.error('Error converting notebook:', error)
    return NextResponse.json(
      { error: 'Failed to convert notebook to markdown' },
      { status: 500 }
    )
  }
}
