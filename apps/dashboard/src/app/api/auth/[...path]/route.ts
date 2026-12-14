import { NextResponse, type NextRequest } from "next/server";
import { auth, isNeonAuthConfigured } from "@/lib/auth/server";

const neonHandlers = auth.handler();

type RouteContext = { params: Promise<{ path: string[] }> };

async function localDevGetFallback() {
  return NextResponse.json({ session: null, user: null }, { status: 200 });
}

async function localDevMutationFallback() {
  return NextResponse.json(
    {
      error:
        "Neon Auth is disabled in local development. Sign in with your local email & password (e.g. amaka@caterlog.dev / Caterlog2026!).",
    },
    { status: 503 }
  );
}

export async function GET(req: NextRequest, ctx: RouteContext) {
  if (!isNeonAuthConfigured) return localDevGetFallback();
  try {
    return await neonHandlers.GET(req, ctx);
  } catch {
    return localDevGetFallback();
  }
}

export async function POST(req: NextRequest, ctx: RouteContext) {
  if (!isNeonAuthConfigured) return localDevMutationFallback();
  return neonHandlers.POST(req, ctx);
}

export async function PUT(req: NextRequest, ctx: RouteContext) {
  if (!isNeonAuthConfigured) return localDevMutationFallback();
  return neonHandlers.PUT(req, ctx);
}

export async function DELETE(req: NextRequest, ctx: RouteContext) {
  if (!isNeonAuthConfigured) return localDevMutationFallback();
  return neonHandlers.DELETE(req, ctx);
}

export async function PATCH(req: NextRequest, ctx: RouteContext) {
  if (!isNeonAuthConfigured) return localDevMutationFallback();
  return neonHandlers.PATCH(req, ctx);
}
