import { NextResponse } from 'next/server';

export async function GET() {
  // Server-Sent Events endpoint for real-time event streaming
  // Note: Frontend currently uses polling via useEvents hook
  // SSE can be implemented for reduced latency
  return NextResponse.json(
    { message: 'SSE endpoint - use polling for now' },
    { status: 501 }
  );
}