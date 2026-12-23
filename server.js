'use strict';

const net = require('net');
const { WebSocketServer, WebSocket } = require('ws');

const WS_PORT = Number(process.env.WS_PORT || 8080);
const TCP_PORT = Number(process.env.TCP_PORT || 8081);

const wss = new WebSocketServer({ port: WS_PORT });

function broadcast(payload) {
  const message = typeof payload === 'string' ? payload : JSON.stringify(payload);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}

wss.on('connection', (socket) => {
  socket.on('message', (data) => {
    const raw = data.toString().trim();
    if (!raw) return;

    try {
      const parsed = JSON.parse(raw);
      broadcast({
        event: parsed.event || 'update',
        entity: parsed.entity || 'unknown',
        id: parsed.id ?? null,
        ts: Math.floor(Date.now() / 1000),
      });
    } catch {
      broadcast(raw);
    }
  });
});

// Hook TCP opsional untuk RealtimeNotifier::notifyTcp dari PHP App-Tier
const tcpServer = net.createServer((conn) => {
  let buffer = '';
  conn.on('data', (chunk) => {
    buffer += chunk.toString('utf8');
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed) broadcast(trimmed);
    }
  });
});

tcpServer.listen(TCP_PORT, '127.0.0.1', () => {
  console.log(`TCP hook PHP aktif di 127.0.0.1:${TCP_PORT}`);
});

console.log(`WebSocket aktif di ws://localhost:${WS_PORT}`);

process.on('SIGINT', () => {
  wss.close();
  tcpServer.close();
  process.exit(0);
});