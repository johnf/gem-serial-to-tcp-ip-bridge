import { createConnection } from 'node:net';
import { SerialPort } from 'serialport';
import { z } from 'zod/v4';
import { GemBin32Net } from './parser.mts';

const envSchema = z.object({
  SERIAL_PORT: z.string().default('/dev/ttyUSB0'),
  BAUD_RATE: z.coerce.number().int().positive().default(115200),
  TCP_HOST: z.string().default('homeassistant.local'),
  TCP_PORT: z.coerce.number().int().min(1).max(65535).default(8000),
});

const config = envSchema.parse(process.env);

let packetsSent = 0;
let packetsFailed = 0;

const serialPort = new SerialPort({
  path: config.SERIAL_PORT,
  baudRate: config.BAUD_RATE,
});
const parser = serialPort.pipe(new GemBin32Net());

const sendPacket = (data: Buffer): void => {
  const socket = createConnection({ host: config.TCP_HOST, port: config.TCP_PORT }, () => {
    socket.end(data);
    packetsSent++;
  });

  socket.on('error', (err) => {
    packetsFailed++;
    console.error(`TCP socket error: ${err.message} (sent: ${packetsSent}, failed: ${packetsFailed})`);
  });
};

parser.on('data', (data: Buffer) => {
  sendPacket(data);
});

serialPort.on('error', (err) => {
  console.error('Serial port error:', err.message);
  process.exit(1);
});

serialPort.on('open', () => {
  console.log(`Config: SERIAL_PORT=${config.SERIAL_PORT} BAUD_RATE=${config.BAUD_RATE} TCP_HOST=${config.TCP_HOST} TCP_PORT=${config.TCP_PORT}`);
  console.log(`Listening on ${config.SERIAL_PORT} at ${config.BAUD_RATE} baud...`);
});

const shutdown = () => {
  console.log(`\nShutting down... (sent: ${packetsSent}, failed: ${packetsFailed})`);
  serialPort.close((err) => {
    if (err) {
      console.error('Error closing port:', err.message);
    }
    process.exit(0);
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
  process.exit(1);
});
