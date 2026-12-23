import { NextResponse, type NextRequest } from "next/server";
import {
  confirmAlertCropsAndNotify,
  createSupabaseAuthVerifierClient,
} from "@/lib/email-alerts";
import { MAX_ALERT_CROPS_COUNT, sanitizeAlertCrops } from "@/lib/farmer-profile";
import { sanitizeTargetAlerts } from "@/lib/price-intelligence";

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    if (!token) {
      return NextResponse.json(
        { ok: false, error: "Authentication token is required." },
        { status: 401 }
      );
    }

    const authClient = createSupabaseAuthVerifierClient();
    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { ok: false, error: "Invalid or expired session. Please sign in again." },
        { status: 401 }
      );
    }

    const userEmail = user.email?.trim() || "";
    if (!userEmail) {
      return NextResponse.json(
        { ok: false, error: "No verified email address is attached to this account." },
        { status: 400 }
      );
    }

    let rawBody: Record<string, unknown> = {};
    try {
      const parsed = await request.json();
      if (parsed && typeof parsed === "object") {
        rawBody = parsed as Record<string, unknown>;
      }
    } catch {
      return NextResponse.json(
        { ok: false, error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const rawCrops = Array.isArray(rawBody.alertCrops) ? rawBody.alertCrops : null;
    if (!rawCrops || rawCrops.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Select between 1 and 3 crops before confirming." },
        { status: 400 }
      );
    }
    if (rawCrops.length > MAX_ALERT_CROPS_COUNT) {
      return NextResponse.json(
        {
          ok: false,
          error: `You can select at most ${MAX_ALERT_CROPS_COUNT} crops.`,
        },
        { status: 400 }
      );
    }

    const sanitizedCrops = sanitizeAlertCrops(rawCrops);
    if (!sanitizedCrops || sanitizedCrops.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Select valid crop names before confirming." },
        { status: 400 }
      );
    }

    const allowedCropKeys = new Set(sanitizedCrops.map((c) => c.toLowerCase()));
    const sanitizedTargets = sanitizeTargetAlerts(rawBody.targetAlerts).filter(
      (item) => allowedCropKeys.has(item.crop.toLowerCase())
    );

    const googleName =
      (typeof user.user_metadata?.full_name === "string" &&
        user.user_metadata.full_name.trim()) ||
      (typeof user.user_metadata?.name === "string" &&
        user.user_metadata.name.trim()) ||
      null;

    const result = await confirmAlertCropsAndNotify({
      userId: user.id,
      userEmail,
      userName: googleName,
      accessToken: token,
      alertCrops: sanitizedCrops,
      targetAlerts: sanitizedTargets,
      originDistrict: rawBody.originDistrict,
      originLabel: rawBody.originLabel,
    });

    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed confirming alert crops.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
