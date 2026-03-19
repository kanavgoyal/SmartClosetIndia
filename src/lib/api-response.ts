import { NextResponse } from "next/server";

export function jsonSuccess<T>(body: T, status = 200) {
  return NextResponse.json(body, { status });
}

export function jsonError(message: string, status = 500, extra?: Record<string, unknown>) {
  return NextResponse.json(
    {
      message,
      ...extra,
    },
    { status },
  );
}
