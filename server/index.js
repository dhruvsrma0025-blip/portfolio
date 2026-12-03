import { app, staticDir } from "./app.js";
import { ADMIN_EMAIL, ADMIN_PASSWORD, PORT } from "./config.js";
import { closeDatabase } from "./db.js";

const server = app.listen(PORT, () => {
  console.log("");
  console.log("  Portfolio server is running");
  console.log(`  → http://localhost:${PORT}`);
  console.log(`  → Admin: http://localhost:${PORT}/admin`);
  console.log(`  → API:   http://localhost:${PORT}/api/health`);
  console.log(
    `  → Frontend: ${staticDir || "not built yet (run npm run build or npm run preview:local)"}`,
  );
  console.log(`  → Admin account: ${ADMIN_EMAIL}`);
  if (ADMIN_PASSWORD === "change-this-strong-password") {
    console.log(
      "  ! Using the placeholder admin password. Set ADMIN_PASSWORD in .env and delete server/data/portfolio.db before first run.",
    );
  }
  console.log("");
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(
      `Port ${PORT} is already in use. Stop the other process or set PORT in .env.`,
    );
  } else {
    console.error(error);
  }
  process.exit(1);
});

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n${signal} received. Shutting down...`);
  server.close(() => {
    closeDatabase();
    process.exit(0);
  });
  setTimeout(() => {
    closeDatabase();
    process.exit(1);
  }, 5000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
