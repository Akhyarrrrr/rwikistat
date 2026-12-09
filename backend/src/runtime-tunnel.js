const net = require('node:net');
const { spawn } = require('node:child_process');

async function openTunnel(container) {
  const sockets = new Set();
  const server = net.createServer((socket) => {
    sockets.add(socket);
    const child = spawn('docker', ['exec', '-i', container, 'python3', '-u', '/opt/rwikistat/tunnel.py'], { windowsHide: true });
    socket.pipe(child.stdin);
    child.stdout.pipe(socket);
    child.stderr.resume();
    child.stdin.on('error', () => socket.destroy());
    child.on('error', () => socket.destroy());
    child.on('close', () => socket.destroy());
    socket.on('error', () => socket.destroy());
    socket.on('close', () => { sockets.delete(socket); child.kill(); });
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return {
    port: server.address().port,
    close: () => new Promise((resolve) => {
      for (const socket of sockets) socket.destroy();
      server.close(resolve);
    }),
  };
}

module.exports = { openTunnel };
