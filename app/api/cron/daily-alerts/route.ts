import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { runDailyEmailAlertsCron } from "@/lib/email-alerts";

function isAuthorizedCronRequest(request: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) return false;
  const authHeader = request.headers.get("authorization") || "";
  const expected = `Bearer ${cronSecret}`;
  const a = Buffer.from(authHeader, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function handleCron(request: NextRequest) {
  if (!process.env.CRON_SECRET?.trim()) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured on the server." },
      { status: 500 }
    );
  }

  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summary = await runDailyEmailAlertsCron();
    return NextResponse.json(summary, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed sending daily email alerts.";
    return NextResponse.json(
      {
        sent: 0,
        skipped: 0,
        failed: 0,
        latestDataDate: null,
        arrivalDate: null,
        errors: [{ farmerId: "system", reason: message }],
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return handleCron(request);
}

export async function POST(request: NextRequest) {
  return handleCron(request);
}
