import { openPort, resume, sleep } from './gem-serial.mts';

const gem = await openPort();

await sleep(6000);
const bytes = gem.take().length;
console.log(`listened 6s: ${bytes} bytes`);

if (bytes === 0) {
  await resume(gem);
  await sleep(6000);
  console.log(`after SYS_ON: ${gem.take().length} bytes`);
}

await gem.close();
