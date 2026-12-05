// Turns an existing account into an admin.
//   npm run make-admin -- you@example.com
//
// A small standalone script (not part of the website), so it talks to
// Postgres directly with the `pg` driver. Sign up and confirm the email
// on the site first, then run this.
import pg from "pg";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Usage: npm run make-admin -- you@example.com");
  process.exit(1);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  // $1 is a placeholder: pg fills in the email safely (no SQL injection).
  const result = await client.query(`update "user" set role = 'admin' where email = $1 returning name`, [email]);
  if (result.rowCount === 0) {
    console.error(`No account with the email ${email}. Sign up on the site first.`);
    process.exitCode = 1;
  } else {
    console.log(`${result.rows[0].name} (${email}) is now an admin. Log out and back in if the Admin link doesn't show.`);
  }
} finally {
  await client.end();
}
