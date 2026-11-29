import util from 'node:util';
import noble from '@stoprocent/noble';
import * as helpers from './helpers.mjs';
import { fatal, warn } from './helpers.mjs';

const BT_IDOTMATRIX_NAME_REGEX = /^(IDM-|LEDnetWF)/;
const BT_IDOTMATRIX_SERVICE_UUID = '00fa';
const BT_IDOTMATRIX_READ_CHARACTERISTICS = 'fa03';
const BT_IDOTMATRIX_WRITE_CHARACTERISTICS = 'fa02';

const DEBUG = false;             // Write debug info on screen
const PROGRESS = false;          // Write upload progress on screen


/**
 * Search for an idotmatrix bluetooth device, either on MAC address, UUID or partial display name.
 * @param {String} name Name or UUID to search for.
 * @returns {import('@stoprocent/noble').Peripheral} The connected device.
 */
export async function discoverDevice (name) {
  let device = null, startTime = Date.now();
  try {
    noble.setMaxListeners(999);
    await noble.waitForPoweredOnAsync();
    await noble.startScanningAsync();
    for await (const peripheral of noble.discoverAsync()) {
      if (DEBUG) 
        console.log('Scan Device:', peripheral.advertisement?.localName);
      if (name === peripheral.id 
          || name === peripheral.address 
          || name === peripheral.advertisement.localName
          || (name === 'auto' && peripheral.advertisement.localName?.match(BT_IDOTMATRIX_NAME_REGEX))) {
        device = peripheral;
        break;
      }
      if (Date.now() - startTime > 6_000)
        console.debug(util.styleText('gray', `Discovered another device: ${peripheral.advertisement.localName || peripheral.address || '???'}`))
    }
    await noble.stopScanningAsync();
  }
  catch (err) {
    await noble.stopScanningAsync();
    fatal('Discovery error', err);
  }
  if (DEBUG) console.log('Device Info:', device);
  return device;
}


/**
 * Connect to an idotmatrix bluetooth device.
 * @param {import('@stoprocent/noble').Peripheral} device 
 */
export async function connectDevice (device) {
  await device.connectAsync();

  const { address } = device;
  const deviceName = device.advertisement.localName;
  console.info(`Found device: ${deviceName}, addr=${address}`);

  const { services, characteristics } = await device.discoverAllServicesAndCharacteristicsAsync();

  if (!services.some(v => v.uuid === BT_IDOTMATRIX_SERVICE_UUID))
    fatal('Device found, but it does not have an idotmatrix service', error);

  device.readStream = characteristics.find(v => v.uuid === BT_IDOTMATRIX_READ_CHARACTERISTICS);
  device.writeStream = characteristics.find(v => v.uuid === BT_IDOTMATRIX_WRITE_CHARACTERISTICS);

  if (!device.readStream || !device.writeStream)
    fatal('Device found, but it does not have proper streams');

  if (device.mtu < 40)
    warn('Device MTU is very low. Indication of weak connection');

  device.readStream.setMaxListeners(999);
  device.writeStream.setMaxListeners(999);

  device.on('disconnect', (reason) => {
    console.info(`Device disconnected, reason=${util.styleText('gray', reason?.message || reason || 'unknown')}`);
  });

  // The device answers most commands with a notification on the read stream.
  // A pending writeData() call consumes its reply. The rest are replies to
  // withoutResponse writes, or ones arriving after the timeout: only shown when debugging.
  device.readStream.on('data', (data) => {
    if (device.replyWaiter?.(data)) return;
    if (DEBUG) logReply(null, data);
  });
  try { await device.readStream.subscribeAsync(); }
  catch (err) { warn('Could not subscribe to device replies', err); }

  device.testConnection = _ => testConnection(device);
  device.writeData = (data, options) => writeData(device, data, options);
}


/**
 * Disconnect the idotmatrix device.
 * @param {import('@stoprocent/noble').Peripheral} device
 */
export async function disconnectDevice (device) {
  if (device.state === 'connected')
    await device.disconnectAsync();
}


/**
 * Test connection.
 * Terminate process with errorcode `1` if write error or no connection.
 * @param {import('@stoprocent/noble').Peripheral} device
 */
async function testConnection (device) {
  if (device.state !== 'connected')
    fatal('Device not in connected state');
  /** @type {import('@stoprocent/noble').Characteristic} */
  const stream = device.writeStream;
  const arr = [ 5, 0, 7, 1, 1 ];  // screen on
  try { await stream.writeAsync(Buffer.from(arr), false); }
  catch (err) { fatal('Device write failed'); }
}


/** 
 * @param {import('@stoprocent/noble').Peripheral} device
 * @param {Buffer} data 
 */
async function writeData (device, data, options = { }) {
  const responseDelay = options.responseDelay ?? 20;
  const replyTimeout = options.replyTimeout ?? 1500;
  const withoutResponse = !!options.withoutResponse;
  if (PROGRESS && options.progress == 0) process.stdout.write('Loading');
  /** @type {import('@stoprocent/noble').Characteristic} */
  const stream = device.writeStream;
  // Listen before writing, since replies can be fast. Callers that write
  // withoutResponse cannot afford to wait for one, so skip it entirely.
  const reply = withoutResponse ? null : waitForReply(device, data, replyTimeout);
  let pos = 0, promise = null;
  while (pos < data.length) {
    const blen = Math.min((device.mtu || 23) - 8, data.length - pos);
    const chunk = Buffer.from(data.subarray(pos, pos + blen));
    if (DEBUG) console.log('Writing:', pos, blen, data.length, 'noResp', withoutResponse);
    if (!withoutResponse) {
      await stream.writeAsync(chunk, false).catch(console.error);
    }
    else {
      // Fire-and-forget; fall back to a write with response if the stack refuses it
      stream.write(chunk, true, (err) => {
        if (DEBUG && err) console.log('Fallback-Write:', options.progress, pos, util.inspect(err));
        if (err) promise = stream.writeAsync(chunk, false).catch(console.error);
      });
    }
    await helpers.sleep(+responseDelay);
    pos += blen;
    if (PROGRESS && options.progress++ >= 0) process.stdout.write('.');
  }
  if (PROGRESS && options.progress >= 0) process.stdout.write('\n');
  await promise;  // but will never throw!
  if (!reply) return null;
  const answer = await reply;
  logReply(data, answer);
  return answer;
}


/**
 * Wait for the device's reply to a command.
 * Only a reply with the same cmd/subcmd as `sent` is accepted, so late replies
 * to earlier writes (e.g. withoutResponse ones) are not mistaken for this one.
 * @param {import('@stoprocent/noble').Peripheral} device
 * @param {Uint8Array} sent The command being written.
 * @param {number} timeout Milliseconds to wait.
 * @returns {Promise<Buffer | null>} The reply, or `null` on timeout.
 */
function waitForReply (device, sent, timeout) {
  return new Promise(resolve => {
    const done = (data) => {
      clearTimeout(timer);
      device.replyWaiter = null;
      resolve(data);
    };
    const timer = setTimeout(_ => done(null), timeout);
    device.replyWaiter = (data) => {
      if (data[2] !== sent[2] || data[3] !== sent[3]) 
        return false;
      done(data);
      return true;
    };
  });
}


/// Meaning of the status byte in a reply `05 00 <cmd> <subcmd> <status>`, keyed on "cmd,subcmd".
const ReplyTable = {
  '0,0':      { name: 'image upload',  upload: true,  codes: { 0: 'finished', 1: 'finished', 2: 'next chunk' } },
  '1,0':      { name: 'GIF upload',    upload: true,  codes: { 0: 'rejected', 1: 'next chunk', 2: 'out of space', 3: 'finished' } },
  '3,0':      { name: 'text upload',   upload: true,  codes: { 0: 'rejected', 3: 'finished' } },
  'freeze':   { name: 'screen freeze', upload: false, codes: { 0: 'toggled',  1: 'toggled' } },
  'default':  { name: 'command',       upload: false, codes: { 0: 'rejected', 1: 'OK' } },
};
const ReplyErrors = new Set([ 'rejected', 'out of space' ]);

/**
 * Print a device reply as hex together with its meaning.
 * Replies have the form `05 00 <cmd> <subcmd> <status>`, except device info (answer to set-time).
 * @param {Uint8Array | null} sent The command that was written (for context), if known.
 * @param {Buffer | null} reply The notification data.
 */
function logReply (sent, reply) {
  const label = util.styleText('magenta', 'Reply') + ':    ';
  if (!reply) return console.log(label + util.styleText('gray', 'none'));
  const [ , , cmd, sub, status ] = reply;
  // Unrecognized reply format: the raw bytes are all there is to show
  let name = 'unknown', text = reply.toString('hex').replace(/(..)(?!$)/g, '$1 '), color = 'yellow';
  if (reply.length >= 9 && reply[0] === 9 && cmd === 1 && sub === 128) {
    const ScreenTypes = { 1: '16x16', 2: '8x32', 3: '32x32', 4: '64x64', 11: '16x64' };
    name = 'device info';
    text = `firmware ${reply[4]}.${String(reply[5]).padStart(2, '0')}, `
      + `screen ${ScreenTypes[reply[7]] ?? reply[7]}, password ${reply[8] ? 'yes' : 'no'}`;
    color = 'green';
  }
  if (reply[0] === 5) {
    // Screen freeze (4 bytes) and text upload share cmd/subcmd 3/0
    const isFreeze = (cmd === 3 && sub === 0 && sent?.length === 4);
    const entry = ReplyTable[isFreeze ? 'freeze' : `${cmd},${sub}`] ?? ReplyTable.default;
    const meaning = entry.codes[status];
    name = entry.name;
    text = meaning ?? `status ${status}`;
    color = !meaning ? 'yellow' : ReplyErrors.has(meaning) ? 'red' : 'green';
    if (entry.upload && ReplyErrors.has(meaning))
      text += ' - try the "reset-device" command';
  }
  console.log(label + name + ': ' + util.styleText(color, text));
}
