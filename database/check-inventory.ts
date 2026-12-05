import "dotenv/config";
import { Pool } from "pg";

async function main() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    const result = await pool.query(`
      SELECT
        "sourceType",
        "sourceCode",
        COUNT(*)::int AS "inventoryRows",
        SUM("quantity")::int AS "quantity",
        SUM("reserved")::int AS "reserved"
      FROM "Inventory"
      GROUP BY "sourceType", "sourceCode"
      ORDER BY "sourceType", "sourceCode"
    `);

    console.table(result.rows);
  } finally {
    await pool.end();
  }
}

main().catch(console.error);
