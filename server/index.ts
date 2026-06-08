import { createApp } from "./app.js";
import { startCleanupJob } from "./cleanup.js";

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "0.0.0.0";
const app = await createApp();
startCleanupJob();

app.listen(port, host, () => {
  const displayHost = host === "0.0.0.0" ? "localhost" : host;
  console.log(`Capture server listening on http://${displayHost}:${port}`);
  if (host === "0.0.0.0") {
    console.log("Capture server is available on this machine's LAN IP.");
  }
});
