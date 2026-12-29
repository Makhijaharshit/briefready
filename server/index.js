import { fileURLToPath } from "node:url";
import express from "express";

const app = express();
const port = process.env.PORT || 3000;

app.get("/api/health", (req, res) => res.json({ ok: true }));

// The built React app, served from the same URL as the API.
app.use(express.static(fileURLToPath(new URL("../client/dist", import.meta.url))));

app.listen(port, (error) => {
  if (error) throw error;
  console.log(`Server listening on port ${port}`);
});
