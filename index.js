import express from "express";
import cron from "node-cron";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

const PORT = 3000;

// ejs path
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use("/audio", express.static(path.join(__dirname, "audio")));

// server sent event
// kumpulan koneksi SSE yang lagi nyangkut, dipakai buat broadcast event
const sseClients = new Set();

// endpoint SSE, koneksi sengaja gak ditutup biar bisa push kapan aja
app.get("/events", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  sseClients.add(res);

  // pas tab ditutup atau refresh, buang dari list biar gak nulis ke socket mati
  req.on("close", () => sseClients.delete(res));
});

// kirim event ke semua client yang lagi konek
function broadcast(payload) {
  // format SSE: "data: <isi>\n\n"
  const data = `data: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) client.write(data);
}

app.get("/", (req, res) => {
  res.render("index", {
    message: "Belajar Cron Job dengan SSE",
  });
});

// "* * * * *" = tiap menit, sementara buat tes
cron.schedule("* * * * *", () => {
  const ts = new Date().toLocaleTimeString("id-ID");
  console.log(`[${ts}] Cron tick — broadcast ke ${sseClients.size} client`);
  broadcast({ type: "play", ts });
});

app.listen(PORT, () => {
  console.log(`SERVER RUNNING ON PORT ${PORT}`);
});
