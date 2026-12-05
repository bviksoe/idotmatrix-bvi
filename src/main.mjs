
import fs from 'node:fs';
import process from 'node:process';
import * as actions from './actions.mjs';
import * as helpers from './helpers.mjs';
import { fatal } from './helpers.mjs';
import { discoverDevice, connectDevice, disconnectDevice } from './device.mjs';


/// Global script variables store
const vars = { emptyOptions: { } };

/** @type {import('@stoprocent/noble').Peripheral} */
let device = null;


/// Execute a command action string...
async function execute (args) {
  const { cmd, options } = helpers.parseArgs(args, vars, actions);
  helpers.logentry('Running', cmd, options)
  await helpers.tryCatch(async _ => actions[cmd](device, options, vars));
  if (vars.rejectedThreshold && device?.rejectedCount >= vars.rejectedThreshold)
    fatal('Too many rejected packages counted')
}


/// Main function for running command-line utility...
export async function main ()
{
  const args = process.argv.slice(2);
  if (args.length < 2) fatal('Missing command line parameters.\nUsage: node index.mjs <device-address or "auto"> <command or @filename>');

  fs.mkdirSync('temp', { recursive: true });

  // Discover bluetooth device...
  console.log('Looking for Bluetooth device...');
  const deviceName = args.shift();
  if (Object.hasOwn(actions, helpers.camelCase(deviceName)))
    fatal('Did you forget to add a discovery device-name or "auto" on command-line?');
  device = await discoverDevice(deviceName)
  if (!device) fatal('No idotmatrix device found.')

  // Connect to bluetooth device
  await connectDevice(device);

  process.on('SIGINT', _ => {
    device?.disconnect(_ => device = null);
    setTimeout(_ => process.exit(42), 200);
  });

  // Read script-file or single action from command-line...
  const cmd = args[0];
  if (cmd[0] === '@') {
    const list = fs.readFileSync(cmd.slice(1), 'utf8')
      .split('\n').map(v => v.trim()).filter(v => v && v[0] !== '#');
    do {
      for (const line of list) {
        const parts = helpers.splitCmd(line);
        await execute(parts);
      }
    } while (device && vars.loopForever);
  }
  else {
    await execute(args);
  }

  // Calmly disconnect from bluetooth device
  if (device)
    await disconnectDevice(device);

  process.exit();
}
