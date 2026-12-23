const http = require('http');
const { WebSocketServer, WebSocket } = require('ws');

const PORT = 8081;

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'POST' && url.pathname === '/broadcast') {
    let rawBody = '';
    req.on('data', (chunk) => {
      rawBody += chunk;
      if (rawBody.length > 1024 * 1024) {
        req.destroy();
      }
    });
    req.on('end', () => {
      let parsed;
      try {
        parsed = JSON.parse(rawBody);
      } catch (_err) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ status: 'error', message: 'Payload bukan JSON valid' }));
        return;
      }

      const channel = url.searchParams.get('channel') || '/koleksi';
      const payload = JSON.stringify(parsed);
      let delivered = 0;

      for (const client of wss.clients) {
        if (client.readyState === WebSocket.OPEN && (client.channel === channel || channel === '*')) {
          client.send(payload);
          delivered++;
        }
      }

      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ status: 'success', delivered }));
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ status: 'error', message: 'Not Found' }));
});

const wss = new WebSocketServer({ server });

wss.on('connection', (socket, req) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  socket.channel = url.pathname || '/';

  socket.on('message', (data) => {
    const text = data.toString();
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN && client.channel === socket.channel) {
        client.send(text);
      }
    }
  });
});

server.listen(PORT, () => {
  console.log(`WebSocket aktif di ws://localhost:${PORT} (HTTP broadcast: http://127.0.0.1:${PORT}/broadcast)`);
});
