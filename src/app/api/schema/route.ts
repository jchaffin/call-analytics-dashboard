import { NextRequest, NextResponse } from 'next/server';
import { writeFile, readFile, unlink } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

// Store custom schema in the qa_agent directory
const CUSTOM_SCHEMA_PATH = path.join(process.cwd(), '../qa_agent/schema_override.json');

export async function GET() {
  try {
    // Try to load custom schema first, then fall back to default from PostCallAnalytics
    if (existsSync(CUSTOM_SCHEMA_PATH)) {
      const customSchema = await readFile(CUSTOM_SCHEMA_PATH, 'utf-8');
      return NextResponse.json(JSON.parse(customSchema));
    }
    
    // Return default schema from PostCallAnalytics model
    // This would need to be imported from the qa_agent module
    const defaultSchema = {
      "type": "object",
      "properties": {
        "call_id": { "type": "string" },
        "brand": { "type": "string" },
        "classification": {
          "type": "object",
          "properties": {
            "automation_type": { "enum": ["Automated", "Escalated"] },
            "resolution_status": { "enum": ["Successful", "Partially Successful", "Unsuccessful"] },
            "intent": { "type": "string" },
            "escalate_reason": { "type": "string" }
          },
          "required": ["automation_type", "resolution_status", "intent"]
        },
        "categories": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "label": { "type": "string" },
              "confidence": { "type": "number", "minimum": 0, "maximum": 1 }
            },
            "required": ["label", "confidence"]
          }
        },
        "qa_scores": {
          "type": "object",
          "properties": {
            "understanding": { "type": "number", "minimum": 0, "maximum": 1 },
            "resolution": { "type": "number", "minimum": 0, "maximum": 1 },
            "policy_adherence": { "type": "number", "minimum": 0, "maximum": 1 },
            "escalation_quality": { "type": "number", "minimum": 0, "maximum": 1 },
            "empathy": { "type": "number", "minimum": 0, "maximum": 1 },
            "guidance_provided": { "type": "number", "minimum": 0, "maximum": 1 }
          },
          "required": ["understanding", "resolution", "policy_adherence", "escalation_quality", "empathy", "guidance_provided"]
        },
        "summary_short": { "type": "string" },
        "summary_detailed": { "type": "string" },
        "next_actions": {
          "type": "array",
          "items": { "type": "string" }
        },
        "citations": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "type": { "type": "string" },
              "turn_indices": { "type": "array", "items": { "type": "integer" } },
              "rationale": { "type": "string" }
            },
            "required": ["type", "turn_indices", "rationale"]
          }
        },
        "red_flags": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "category": { "type": "string" },
              "message": { "type": "string" },
              "severity": { "enum": ["low", "medium", "high"] }
            },
            "required": ["category", "message", "severity"]
          }
        }
      },
      "required": ["call_id", "classification", "categories", "qa_scores", "summary_short", "summary_detailed", "next_actions", "citations", "red_flags"]
    };
    
    return NextResponse.json(defaultSchema);
  } catch (error) {
    console.error('Failed to load schema:', error);
    return NextResponse.json({ error: 'Failed to load schema' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { schema } = body;
    
    if (!schema || typeof schema !== 'object') {
      return NextResponse.json({ error: 'Valid schema object is required' }, { status: 400 });
    }
    
    await writeFile(CUSTOM_SCHEMA_PATH, JSON.stringify(schema, null, 2), 'utf-8');
    
    return NextResponse.json({ success: true, message: 'Schema saved successfully' });
  } catch (error) {
    console.error('Failed to save schema:', error);
    return NextResponse.json({ error: 'Failed to save schema' }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    if (existsSync(CUSTOM_SCHEMA_PATH)) {
      await unlink(CUSTOM_SCHEMA_PATH);
    }
    
    return NextResponse.json({ success: true, message: 'Reset to default schema' });
  } catch (error) {
    console.error('Failed to reset schema:', error);
    return NextResponse.json({ error: 'Failed to reset schema' }, { status: 500 });
  }
}