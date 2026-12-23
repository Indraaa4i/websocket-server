const { WebSocketServer, WebSocket } = require('ws');
const wss = new WebSocketServer({ port: 8081 });

wss.on('connection', (socket) => {
  socket.on('message', (data) => {
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) client.send(data.toString());
    }
  });
});
console.log('WebSocket aktif di ws://localhost:8081');