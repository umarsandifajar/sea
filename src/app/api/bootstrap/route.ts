import { NextResponse } from "next/server";
import { getBootstrapData } from "@/lib/db/bootstrap";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getBootstrapData());
}
