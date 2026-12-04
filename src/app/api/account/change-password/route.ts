
import { NextResponse } from "next/server";
import { connection } from "next/server";
import { cookies } from "next/headers";

import { db } from "@/lib/db";
import {
  getCurrentUser,
  hashSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";
import {
  hashPassword,
  verifyPassword,
} from "@/lib/auth/password";

export async function PATCH(request: Request) {
  await connection();

  let client;

  try {
    const user = await getCurrentUser();

    if (!user || user.role !== "CUSTOMER") {
      return NextResponse.json(
        { message: "Please sign in to change your password." },
        { status: 401 }
      );
    }

    const cookieStore = await cookies();
    const currentToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (!currentToken) {
      return NextResponse.json(
        { message: "Your session has expired. Please sign in again." },
        { status: 401 }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid request body." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { message: "Invalid request body." },
        { status: 400 }
      );
    }

    const data = body as Record<string, unknown>;

    const currentPassword =
      typeof data.currentPassword === "string"
        ? data.currentPassword
        : "";

    const newPassword =
      typeof data.newPassword === "string"
        ? data.newPassword
        : "";

    const confirmPassword =
      typeof data.confirmPassword === "string"
        ? data.confirmPassword
        : "";

    if (!currentPassword || !newPassword || !confirmPassword) {
      return NextResponse.json(
        { message: "Please fill in all password fields." },
        { status: 400 }
      );
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      return NextResponse.json(
        { message: "New password must contain between 8 and 128 characters." },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { message: "New password and confirmation do not match." },
        { status: 400 }
      );
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        { message: "Your new password must be different from your current password." },
        { status: 400 }
      );
    }

    client = await db.connect();

    await client.query("BEGIN");

    const userResult = await client.query<{
      passwordHash: string;
    }>(
      `SELECT "passwordHash"
       FROM "User"
       WHERE "id" = $1
         AND "role" = 'CUSTOMER'
         AND "status" = 'ACTIVE'
         AND "emailVerified" = TRUE
       FOR UPDATE`,
      [user.id]
    );

    if (userResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { message: "Unable to change your password." },
        { status: 404 }
      );
    }

    const storedHash = userResult.rows[0].passwordHash;

    const isCurrentPasswordValid = await verifyPassword(
      currentPassword,
      storedHash
    );

    if (!isCurrentPasswordValid) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { message: "Your current password is incorrect." },
        { status: 400 }
      );
    }

    const isSamePassword = await verifyPassword(
      newPassword,
      storedHash
    );

    if (isSamePassword) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { message: "Please choose a password you have not used before." },
        { status: 400 }
      );
    }

    const newPasswordHash = await hashPassword(newPassword);
    const currentTokenHash = hashSessionToken(currentToken);

    await client.query(
      `UPDATE "User"
       SET "passwordHash" = $1,
           "updatedAt" = NOW()
       WHERE "id" = $2`,
      [newPasswordHash, user.id]
    );

    // Revoke every other active session.
    // Keep the current browser session logged in.
    await client.query(
      `UPDATE "Session"
       SET "revokedAt" = NOW()
       WHERE "userId" = $1
         AND "tokenHash" <> $2
         AND "revokedAt" IS NULL`,
      [user.id, currentTokenHash]
    );

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: "Your password has been changed successfully. Other active sessions have been signed out.",
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Change password error:", error);

    return NextResponse.json(
      { message: "Unable to change your password. Please try again later." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
