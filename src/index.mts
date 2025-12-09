import { createConnection } from 'node:net';
import { SerialPort } from 'serialport';
import { GemBin32Net } from './parser.mts';

const SERIAL_PORT = process.env.SERIAL_PORT ?? '/dev/ttyUSB0';
const BAUD_RATE = Number(process.env.BAUD_RATE) || 115200;
const TCP_HOST = process.env.TCP_HOST ?? 'homeassistant.local';
const TCP_PORT = Number(process.env.TCP_PORT) || 8000;

const serialPort = new SerialPort({
  path: SERIAL_PORT,
  baudRate: BAUD_RATE,
});
const parser = serialPort.pipe(new GemBin32Net());

const sendPacket = (data: Buffer): void => {
  const socket = createConnection({ host: TCP_HOST, port: TCP_PORT }, () => {
    socket.end(data);
  });

  socket.on('error', (err) => {
    console.error('TCP socket error:', err.message);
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
  console.log(`Listening on ${SERIAL_PORT} at ${BAUD_RATE} baud...`);
  console.log('Press Ctrl+C to exit\n');
});

process.on('SIGINT', () => {
  console.log('\n');
  console.log('\nClosing serial port...');
  serialPort.close((err) => {
    if (err) {
      console.error('Error closing port:', err.message);
    }

    process.exit(0);
  });
});
