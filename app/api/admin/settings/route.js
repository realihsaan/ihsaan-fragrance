import { NextResponse } from "next/server";
import { authorizeAdmin } from "../../../../lib/server/admin";
import { getDatabasePool } from "../../../../lib/server/db";

export const runtime = "nodejs";

const ALLOWED_KEYS = new Set([
  "bank_name",
  "bank_account_title",
  "bank_account_number",
  "bank_iban",
  "bank_branch",
  "wallet_merchant_name",
  "wallet_merchant_mobile",
]);

function responseForAuthorization(auth) {
  return auth.error ? NextResponse.json({ error: auth.error }, { status: auth.status }) : null;
}

export async function GET() {
  try {
    const auth = await authorizeAdmin();
    const denied = responseForAuthorization(auth);
    if (denied) return denied;

    const pool = getDatabasePool();
    const [rows] = await pool.query(
      `SELECT setting_key, setting_value FROM store_settings WHERE setting_key IN (?)`,
      [[...ALLOWED_KEYS]],
    );

    const settings = {};
    for (const row of rows) {
      settings[row.setting_key] = row.setting_value;
    }
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("Failed to fetch settings:", error);
    return NextResponse.json({ error: "Could not load settings." }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const auth = await authorizeAdmin();
    const denied = responseForAuthorization(auth);
    if (denied) return denied;

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }

    const updates = typeof body === "object" && !Array.isArray(body) ? body : {};
    const keys = Object.keys(updates).filter((k) => ALLOWED_KEYS.has(k));
    if (keys.length === 0) {
      return NextResponse.json({ error: "No valid settings to update." }, { status: 400 });
    }

    const pool = getDatabasePool();
    for (const key of keys) {
      const value = String(updates[key] ?? "");
      await pool.execute(
        `INSERT INTO store_settings (setting_key, setting_value) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
        [key, value],
      );
    }

    return NextResponse.json({ ok: true, updated: keys });
  } catch (error) {
    console.error("Failed to update settings:", error);
    return NextResponse.json({ error: "Could not save settings." }, { status: 500 });
  }
}
