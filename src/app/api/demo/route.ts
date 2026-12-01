import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, seedSampleOcean } from "@/lib/db";
import { accounts, transferJobs } from "@/lib/db/schema";

export async function POST(req: Request) {
  const body = (await req.json()) as { action?: "seed" | "clear" };
  const db = getDb();

  if (body.action === "clear") {
    db.delete(accounts).where(eq(accounts.isSample, true)).run();
    db.delete(transferJobs).run();
    return NextResponse.json({ status: "cleared" });
  }

  if (body.action === "seed") {
    seedSampleOcean(db);
    return NextResponse.json({ status: "seeded" });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
