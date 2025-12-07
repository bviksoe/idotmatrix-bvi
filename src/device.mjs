import util from 'node:util';
import noble from '@stoprocent/noble';
import * as helpers from './helpers.mjs';
import { fatal, warn } from './helpers.mjs';

const BT_IDOTMATRIX_NAME_REGEX = /^(IDM-|LEDnetWF)/;
const BT_IDOTMATRIX_SERVICE_UUID = '00fa';
const BT_IDOTMATRIX_READ_CHARACTERISTICS = 'fa03';
const BT_IDOTMATRIX_WRITE_CHARACTERISTICS = 'fa02';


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
      //console.log('Device:', peripheral);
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
  let withoutResponse = !!options.withoutResponse;
  if (options.progress == 0) process.stdout.write('Loading');
  /** @type {import('@stoprocent/noble').Characteristic} */
  const stream = device.writeStream;
  let pos = 0, promise = null;
  while (pos < data.length) {
    const blen = Math.min(device.mtu - 8, data.length - pos);
//console.log(pos, blen, data.length, 'noResp', withoutResponse);
    if (!withoutResponse) {
      promise = stream.writeAsync(Buffer.from(data, pos, blen), withoutResponse)
        .catch(console.error);
    }
    else {
      stream.write(Buffer.from(data, pos, blen), withoutResponse, (err) => {
//console.log('write', err, options.progress, pos, util.inspect(err), typeof err);
        if (err) promise = stream.writeAsync(Buffer.from(data, pos, blen), false)
            .catch(console.error);
      });
    }
    await helpers.sleep(+responseDelay);
    withoutResponse = true;
    pos += blen;
    if (options.progress++ >= 0) process.stdout.write('.');
  }
  if (options.progress >= 0) process.stdout.write('\n');
  return promise;  // but will never throw!
}
