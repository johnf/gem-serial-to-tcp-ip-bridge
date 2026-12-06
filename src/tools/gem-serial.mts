import { SerialPort } from 'serialport';
import { z } from 'zod/v4';

const config = z
  .object({
    SERIAL_PORT: z.string().default('/dev/ttyUSB0'),
    BAUD_RATE: z.coerce.number().int().positive().default(115200),
  })
  .parse(process.env);

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const openPort = async () => {
  const port = new SerialPort({ path: config.SERIAL_PORT, baudRate: config.BAUD_RATE, autoOpen: false });
  await new Promise<void>((resolve, reject) => port.open((err) => (err ? reject(err) : resolve())));

  let buf = Buffer.alloc(0);
  port.on('data', (d: Buffer) => {
    buf = Buffer.concat([buf, d]);
  });

  const take = () => {
    const out = buf;
    buf = Buffer.alloc(0);
    return out;
  };

  // Commands are sent as ^^^ + 6 characters; replies arrive with no terminator, so wait a fixed time.
  const send = async (command: string, waitMs = 800) => {
    take();
    port.write(`^^^${command}`);
    await sleep(waitMs);
    return take().toString('latin1');
  };

  const close = () => new Promise<void>((resolve) => port.close(() => resolve()));

  return { send, take, close };
};

type Gem = Awaited<ReturnType<typeof openPort>>;

// The GEM answers SYS_ON with "_ON"; it sometimes misses the first one and stays silent, which stops the bridge's packets.
export const resume = async (gem: Gem) => {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const reply = await gem.send('SYS_ON', 2000);
    console.log(`SYS_ON (attempt ${attempt}) ->`, JSON.stringify(reply.slice(0, 8)));
    if (reply.includes('_ON')) {
      return true;
    }
    await sleep(500);
  }
  console.error('WARNING: GEM did not confirm SYS_ON; packets may be stopped. Run gem-listen.mts.');
  return false;
};

// Pauses packet output so replies aren't mixed into the binary stream, runs fn, then always resumes.
export const withPausedGem = async (fn: (gem: Gem) => Promise<void>) => {
  const gem = await openPort();
  try {
    console.log('SYSOFF ->', JSON.stringify((await gem.send('SYSOFF', 2000)).slice(-8)));
    await sleep(1000);
    await fn(gem);
  } finally {
    const resumed = await resume(gem);
    await gem.close();
    if (!resumed) {
      process.exitCode = 1;
    }
  }
};
