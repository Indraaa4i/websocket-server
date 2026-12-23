"use strict";

const net = require("net");

const TCP_HOST = process.env.TCP_HOST || "127.0.0.1";
const TCP_PORT = Number(process.env.TCP_PORT || 8081);

const payload = JSON.stringify({
  event: "update",
  entity: "anggota",
  id: 1,
  ts: Math.floor(Date.now() / 1000),
});

const client = net.createConnection({ host: TCP_HOST, port: TCP_PORT }, () => {
  client.write(payload + "\n");
  client.end();
});

client.on("close", () => {
  console.log("Terkirim ke TCP hook:", payload);
});

client.on("error", (err) => {
  console.error("Gagal kirim ke TCP hook:", err.message);
  process.exit(1);
});