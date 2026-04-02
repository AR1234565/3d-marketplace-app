import { NextResponse } from 'next/server';

/** Standard error body for marketplace JSON APIs */
export type ApiErrorBody = {
  error: string;
  /** Optional stable machine-readable code for clients */
  code?: string;
};

export function apiJsonError(message: string, status: number, code?: string): NextResponse<ApiErrorBody> {
  const body: ApiErrorBody = { error: message };
  if (code !== undefined) body.code = code;
  return NextResponse.json(body, { status });
}
