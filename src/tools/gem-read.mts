import { withPausedGem } from './gem-serial.mts';

const channels = Array.from({ length: 32 }, (_, i) => i + 1);

await withPausedGem(async (gem) => {
  for (const channel of channels) {
    const nn = String(channel).padStart(2, '0');
    console.log(`RQSPH${nn} ->`, JSON.stringify((await gem.send(`RQSPH${nn}`, 400)).trim()));
  }
  console.log('RQSRPT ->', JSON.stringify((await gem.send('RQSRPT')).trim()));
  console.log('RQSAOP ->', JSON.stringify((await gem.send('RQSAOP', 1500)).trim()));
  console.log('RQSALL ->', JSON.stringify((await gem.send('RQSALL', 3000)).trim()));
});
