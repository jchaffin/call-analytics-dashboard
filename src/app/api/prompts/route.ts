import { NextRequest, NextResponse } from 'next/server';
import { writeFile, readFile, unlink } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

// Store custom prompts in the qa_agent directory
const CUSTOM_PROMPT_PATH = path.join(process.cwd(), '../qa_agent/custom_prompt.txt');

const DEFAULT_PROMPT = `You are an ecommerce QA analyst. Analyze the call transcript and produce structured analytics.

Your output MUST strictly validate against the provided JSON Schema. Follow these rules:
- Use snake_case keys exactly as in the schema (no camelCase)
- Include ALL required fields from the schema. Use empty arrays for empty lists
- Do NOT add extra fields
- Enum fields must use one of the allowed values and correct casing
- Numeric fields (floats/ints) must be numbers, not strings
- categories must be a list of objects with label (string) and confidence (0..1)
- Speakers in sanitized_turns must be one of 'AGENT'|'CUSTOMER'|'SYSTEM'
- sanitized_turns must be a list of objects with keys: idx (int), speaker (AGENT|CUSTOMER|SYSTEM), text (string), timestamp_ms (number|null)
- customer_sentiment (if present) must be an object with keys: start ('Negative'|'Neutral'|'Positive'), end ('Negative'|'Neutral'|'Positive'), trend ('up'|'down'|'flat'), delta (number)
- red_flags items MUST contain 'category' (not 'type'), 'message', 'severity' fields
- Use EXACT field names from the schema - no variations or synonyms
- next_actions should contain 2-4 specific actionable items based on the call outcome
- citations should reference specific turn indices where important decisions or guidance occurred
- Always include at least one citation for resolution attempts or key agent responses

Focus on:
- Customer intent and satisfaction
- Agent performance and adherence to policies  
- Resolution quality and next steps
- Identifying any red flags or areas for improvement

Return only the JSON object, no markdown.`;

export async function GET() {
  try {
    let prompt = DEFAULT_PROMPT;
    
    if (existsSync(CUSTOM_PROMPT_PATH)) {
      prompt = await readFile(CUSTOM_PROMPT_PATH, 'utf-8');
    }
    
    return NextResponse.json({ prompt });
  } catch (error) {
    console.error('Failed to load prompt:', error);
    return NextResponse.json({ prompt: DEFAULT_PROMPT });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt } = body;
    
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }
    
    await writeFile(CUSTOM_PROMPT_PATH, prompt, 'utf-8');
    
    return NextResponse.json({ success: true, message: 'Prompt saved successfully' });
  } catch (error) {
    console.error('Failed to save prompt:', error);
    return NextResponse.json({ error: 'Failed to save prompt' }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    if (existsSync(CUSTOM_PROMPT_PATH)) {
      await unlink(CUSTOM_PROMPT_PATH);
    }
    
    return NextResponse.json({ success: true, message: 'Reset to default prompt' });
  } catch (error) {
    console.error('Failed to reset prompt:', error);
    return NextResponse.json({ error: 'Failed to reset prompt' }, { status: 500 });
  }
}
