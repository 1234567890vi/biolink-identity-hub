import net from 'net';

const PORT = parseInt(process.env.ADMIN_PORT || '3002', 10);
const TARGET_PORT = 3001;
const TARGET_HOST = '127.0.0.1';

// High-performance transparent TCP stream forwarder
// Supports 100% of HTTP, WebSocket (ws:// / wss://), and SSE protocols
// with zero packet parsing or header corruption.
const server = net.createServer((clientSocket) => {
  const targetSocket = net.connect(TARGET_PORT, TARGET_HOST);

  clientSocket.pipe(targetSocket);
  targetSocket.pipe(clientSocket);

  clientSocket.on('error', () => {
    targetSocket.destroy();
  });

  targetSocket.on('error', () => {
    clientSocket.destroy();
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[TCP Proxy] Port ${PORT} forwarding directly to ${TARGET_HOST}:${TARGET_PORT}`);
});
