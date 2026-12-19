import { NextResponse, type NextRequest } from "next/server";
import {
  createSupabaseAuthVerifierClient,
  sendTestAlertForAuthenticatedUser,
  type TestAlertOverrides,
} from "@/lib/email-alerts";

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    if (!token) {
      return NextResponse.json(
        { error: "Authentication token is required." },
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
        { error: "Invalid or expired session. Please sign in again." },
        { status: 401 }
      );
    }

    const userEmail = user.email?.trim() || "";
    if (!userEmail) {
      return NextResponse.json(
        { error: "No verified email address is attached to this account." },
        { status: 400 }
      );
    }

    let overrides: TestAlertOverrides = {};
    try {
      const body = (await request.json()) as Record<string, unknown>;
      if (body && typeof body === "object") {
        overrides = {
          crop: typeof body.crop === "string" ? body.crop : undefined,
          variety: typeof body.variety === "string" ? body.variety : undefined,
          quantityQtl:
            typeof body.quantityQtl === "number" ? body.quantityQtl : undefined,
          ratePerKm:
            typeof body.ratePerKm === "number" ? body.ratePerKm : undefined,
          hamaliPerQtl:
            typeof body.hamaliPerQtl === "number"
              ? body.hamaliPerQtl
              : undefined,
          originDistrictEn:
            typeof body.originDistrictEn === "string"
              ? body.originDistrictEn
              : undefined,
          originDistrictKn:
            typeof body.originDistrictKn === "string"
              ? body.originDistrictKn
              : undefined,
          originLabel:
            typeof body.originLabel === "string" ? body.originLabel : undefined,
          originLat:
            typeof body.originLat === "number" ? body.originLat : undefined,
          originLon:
            typeof body.originLon === "number" ? body.originLon : undefined,
        };
      }
    } catch {
      // Empty or non-JSON body is fine; fall back to stored profile preferences.
    }

    const googleName =
      (typeof user.user_metadata?.full_name === "string" &&
        user.user_metadata.full_name.trim()) ||
      (typeof user.user_metadata?.name === "string" &&
        user.user_metadata.name.trim()) ||
      null;

    const result = await sendTestAlertForAuthenticatedUser({
      userId: user.id,
      userEmail,
      userName: googleName,
      accessToken: token,
      overrides,
    });

    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed sending test email.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
