import { withPausedGem } from './gem-serial.mts';

const commands = process.argv.slice(2);
if (commands.length === 0) {
  console.error('usage: gem-cmd.mts <CMD> [CMD...]   (without the ^^^ prefix, e.g. RQSPH08 C08PHC)');
  process.exit(2);
}

await withPausedGem(async (gem) => {
  for (const command of commands) {
    console.log(`${command} ->`, JSON.stringify((await gem.send(command)).trim()));
  }
});
