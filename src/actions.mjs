
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import * as shell from 'node:child_process';
import * as jimp from "jimp";
import * as gifwrap from "gifwrap";
import * as jimpfonts from "jimp/fonts";
import * as helpers from './helpers.mjs';
import { fatal, warn, DEBUG } from './helpers.mjs';

//
// | Command            | Cmd     | Subcode |
// |--------------------|---------|---------|
// | PNG image          | 0       | 0       |
// | Scrolltext         | 0       | 1       |
// | Music Rythm        | 0       | 2       | -
// | Effect             | 0       | 3       |
// | GIF image          | 1       | 0       |
// | Set Time           | 1       | 128     |
// | Delete Device      | 2       | 1       |
// | Clear Screen       | 2       | 2       |
// | Day/Night Schedule | 2       | 128     |
// | Screen Freeze      | 3       | 0       |
// | Set Speed          | 3       | 1       | *
// | Set Password       | 4       | 2       | -
// | Screen Brightness  | 4       | 128     |
// | Set Pixel          | 5       | 1       |
// | Clock              | 6       | 1       |
// | Screen Flip        | 6       | 128     |
// | Screen On/Off      | 7       | 1       |
// | Set Time Indicator | 7       | 128     | *
// | Countdown          | 8       | 128     |
// | Chronograph        | 9       | 128     |
// | Scoreboard         | 10      | 128     |
// | Set Microphone     | 11      | 128     | -
// | Set Joint          | 12      | 128     | **
// |--------------------|---------|---------|
//  (-)  Not added in this library
//  (*)  Not working in Device
//  (**) Unknown feature
//

const tempdir = path.join(import.meta.dirname, '..', 'temp');

export async function testConnection (device, options) {
  await device.testConnection();
}

// Soft reset of the device internals (no data is deleted), then restore brightness to 80%.
// Fixes the state where simple commands work, but text/GIF/image uploads are rejected.
export async function resetDevice (device, options) {
  await device.writeData(new Uint8Array([ 4, 0, 3, 128 ]));
  await device.writeData(new Uint8Array([ 5, 0, 4, 128, 80 ]));
  await helpers.sleep(2000);  // Device rejects uploads for ~1s after a reset
}

export async function resetDeviceHard (device, options) {
  const arr = new Uint8Array([ 17, 0, 2, 1, 12, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 ]);
  await device.writeData(arr);
}

export async function screenFreeze (device, options) {
  const arr = new Uint8Array([ 4, 0, 3, 0 ]);
  await device.writeData(arr);
}

export async function screenOff (device, options) {
  const arr = new Uint8Array([ 5, 0, 7, 1, 0 ]);
  await device.writeData(arr);
}

export async function screenOn (device, options) {
  const arr = new Uint8Array([ 5, 0, 7, 1, 1 ]);
  await device.writeData(arr);
}

export async function flipScreen (device, options) {
  const flip = (options.flip ? 1 : 0);
  const arr = new Uint8Array([ 5, 0, 6, 128, flip ]);
  await device.writeData(arr);
}

export async function setBrightness (device, options) {
  const percent = helpers.clamp(+options.percent, 0, 100);
  const arr = new Uint8Array([ 5, 0, 4, 128, percent ]);
  await device.writeData(arr);
}
setBrightness.defaultParam = 'percent';

export async function setEcoMode (device, options) {
  const OnOffStyles = { 'on': 1, 'off': 0 };
  const { startTime, endTime, light } = options;
  const flag = helpers.parseEnum(options.flag, OnOffStyles, 0);
  const [ startHour, startMinute ] = helpers.parseTime(startTime);
  const [ endHour, endMinute ] = helpers.parseTime(endTime);
  const arr = new Uint8Array([ 10, 0, 2, 128, +flag || 0, startHour % 24, startMinute % 60, endHour % 24, endMinute % 60, light % 256 ]);
  await device.writeData(arr);
}
setEcoMode.defaultParam = 'flag';

export async function clock (device, options) {
  const ClockStyles = { 'default': 0, 'xmas': 1, 'racing': 2, 'inverted': 3, 'hourglass': 4, 'frame': 5, 'square': 6, 'band': 7 };
  let sb = helpers.parseEnum(options.style, ClockStyles, 0);
  sb |= (options.hours24 ? 64 : 0);
  sb |= (options.showDate ? 128 : 0);
  const color = helpers.parseColor(options.color);
  const arr = new Uint8Array([ 8, 0, 6, 1, sb, color.r, color.g, color.b ]);
  await device.writeData(arr, options);
}
clock.defaultParam = 'style';

export async function clearScreen (device, options) {
  const color = helpers.parseColor(options.color, 'black');
  const arr = new Uint8Array([ 7, 0, 2, 2, color.r, color.g, color.b ]);
  await device.writeData(arr, options);
}
clearScreen.defaultParam = 'color';

export async function drawPixel (device, options) {
  const pos = helpers.parseCoordinate(options.pos ?? options.xy);
  const color = helpers.parseColor(pos.color ?? options.color);
  const arr = new Uint8Array([ 10, 0, 5, 1, 0, color.r, color.g, color.b, pos.x, pos.y ]);
  await device.writeData(arr, options);
}
drawPixel.defaultParam = 'pos';

export async function drawPixels (device, options) {
  const DrawStyles = { 'plot': 0, 'mirrorx': 1, 'mirrory': 2 };
  const color = helpers.parseColor(options.color);
  const style = helpers.parseEnum(options.style, DrawStyles, 0);
  const coords = Uint8Array.from( options.coords.map(c => helpers.parseCoordinate(c)).map(c => ([ c.x, c.y ])).flat() );
  const hdrSize = 8;
  const buf = Buffer.alloc(hdrSize);
  buf.writeInt16LE(hdrSize + coords.length, 0);
  buf.writeUInt8(5, 2);
  buf.writeUInt8(1, 3);
  buf.writeUInt8(style, 4);
  buf.writeUInt8(color.r, 5);
  buf.writeUInt8(color.g, 6);
  buf.writeUInt8(color.b, 7);
  const arr = Buffer.concat([ buf, coords ]);
  await device.writeData(arr, options);
}
drawPixels.defaultParam = 'coords';

export async function setTime (device, options) {
  if (!options.time) options.time = 'now';
  if (options.time === 'now') options.time = Date.now();
  const date = new Date(options.time);
  const arr = new Uint8Array([ 11, 0, 1, 128, date.getFullYear() % 256, date.getMonth(), date.getDate(), date.getDay(), date.getHours(), date.getMinutes(), date.getSeconds() ]);
  await device.writeData(arr);
}
setTime.defaultParam = 'time';

export async function effect (device, options) {
  if (!options.colors) options.colors = [ 'red', 'green', 'blue' ];
  const { style, colors } = options;
  const rgbValues = Uint8Array.from( colors.map(v => helpers.parseColor(v)).flatMap(c => ([ c.r, c.g, c.b ])) );
  if (rgbValues.length > 240) fatal('Too many colors');
  const hdrSize = 7;
  const hdr = new Uint8Array([ hdrSize + rgbValues.length, 0, 3, 2, style || 0, 90, rgbValues.length ]);
  const arr = Buffer.concat([ hdr, rgbValues ]);
  await device.writeData(arr);
}
effect.defaultParam = 'style';

export async function countdown (device, options) {
  const CountdownModes = { 'disable': 0, 'start': 1, 'pause': 2, 'continue': 3 };
  const mode = helpers.parseEnum(options.mode, CountdownModes, 1);
  const [ minutes, seconds ] = helpers.parseTime(options.time, '01:00');
  const arr = new Uint8Array([ 7, 0, 8, 128, mode, helpers.clamp(+minutes, 0, 99), helpers.clamp(+seconds, 0, 59) ]);
  await device.writeData(arr);
}
countdown.defaultParam = 'time';

export async function chronograph (device, options) {
  const ChronoModes = { 'reset': 0, 'start': 1, 'pause': 2, 'continue': 3 };
  const mode = helpers.parseEnum(options.mode, ChronoModes, 1);
  const arr = new Uint8Array([ 5, 0, 9, 128, mode ]);
  await device.writeData(arr, options);
}
chronograph.defaultParam = 'mode';

export async function scoreboard (device, options) {
  if (options.score2 === undefined) fatal('Missing score values for scoreboard action');
  const { score1, score2 } = options;
  const buf = Buffer.alloc(8);
  buf.writeInt16LE(8, 0);
  buf.writeUInt8(10, 2);
  buf.writeUInt8(128, 3);
  buf.writeInt16LE(helpers.clamp(+score1, 0, 999), 4);
  buf.writeInt16LE(helpers.clamp(+score2, 0, 999), 6);
  await device.writeData(buf);
}

export async function setDrawMode (device, options) {
  const DrawModes = { 'disable': 0, 'diy': 1 };
  const mode = helpers.parseEnum(options.mode, DrawModes, 0);
  const arr = new Uint8Array([ 5, 0, 4, 1, mode ]);
  await device.writeData(arr);
}
setDrawMode.defaultParam = 'mode';

export async function image (device, options) {  
  await setDrawMode(device, { mode: 'diy' });
  const { file, screenSize, raw } = options;
  const scaleAlgo = helpers.parseScalingAlgorithm(options.scaleAlgo, file);
  const [ dimX, dimY ] = helpers.parseDimensions(screenSize);
  let imgFile = file;
  if (!raw) {
    await helpers.ensureFFMPEG();
    imgFile = path.join(tempdir, device.id + '.png');
    const args = [ '-i', file, '-vf', `scale=${dimX}x${dimY}:flags=${scaleAlgo}`, '-y', imgFile ];
    const out = shell.spawnSync('ffmpeg', args);
    if (out.status !== 0) warn('FFMPEG failed:', out.stderr + '\n' + 'ffmpeg ' + args.map(v => `"${v}"`).join(' '));
  }
  const image = await fs.promises.readFile(imgFile);
  const chunks = helpers.splitBuffer(image, 4096);
  for (let idx = 0; idx < chunks.length; idx++) {
    const chunk = chunks[idx];
    const hdrSize = 9;
    const lsize = hdrSize + chunk.length;
    const buf = Buffer.alloc(hdrSize);
    buf.writeInt16LE(lsize, 0);
    buf.writeUInt8(0, 2);
    buf.writeUInt8(0, 3);
    buf.writeUInt8(idx > 0 ? 2 : 0, 4);
    buf.writeUInt32LE(image.length, 5);
    const arr = Buffer.concat([ buf, chunk ]);
    await device.writeData(arr, { progress: idx });
  }
}
image.defaultParam = 'file';

export async function gif (device, options) {
  await setDrawMode(device, { mode: 'diy' });
  const { file, screenSize, raw } = options;
  const [ dimX, dimY ] = helpers.parseDimensions(screenSize);
  const scaleAlgo = helpers.parseScalingAlgorithm(options.scaleAlgo, file);
  let imgFile = file;
  if (!raw) {
    await helpers.ensureFFMPEG();
    imgFile = path.join(tempdir, device.id + '.gif');
    //const args = [ '-i', file, '-vf', 'scale=32:32:flags=neighbor:sws_dither=0', '-y', imgFile ];
    const args = [ '-i', file, '-filter_complex', `scale=${dimX}x${dimY}:flags=${scaleAlgo},split[a][b]; [b]palettegen=reserve_transparent=1:transparency_color=#000000[p]; [a][p]paletteuse=dither=none:new=1`, '-loop', '0', '-gifflags', '-offsetting', '-y', imgFile ]; 
    const out = shell.spawnSync('ffmpeg', args);
    if (out.status !== 0) warn('FFMPEG failed:', out.stderr + '\n' + 'ffmpeg ' + args.map(v => `"${v}"`).join(' '));
  }
  const image = await fs.promises.readFile(imgFile);
  const crc32 = zlib.crc32(image);
  const chunks = helpers.splitBuffer(image, 4096);
  for (let idx = 0; idx < chunks.length; idx++) {
    const chunk = chunks[idx];
    const hdrSize = 16;
    const lsize = hdrSize + chunk.length;
    const buf = Buffer.alloc(hdrSize);
    buf.writeInt16LE(lsize, 0);
    buf.writeUInt8(1, 2);
    buf.writeUInt8(0, 3);
    buf.writeUInt8(idx > 0 ? 2 : 0, 4);
    buf.writeUInt32LE(image.length, 5);
    buf.writeUInt32LE(crc32, 9);
    buf.writeUInt8(5, 13);
    buf.writeUInt8(0, 14);
    buf.writeUInt8(13, 15);
    const arr = Buffer.concat([ buf, chunk ]);
    await device.writeData(arr, { progress: idx });
  }
}
gif.defaultParam = 'file';

export async function scrolltext (device, options) {
  const TextStyles = { 'fixed': 0, 'marquee': 1, 'rtl': 2, 'scrollup': 3, 'scrolldown': 4, 'strobe': 5, 'fade': 6, 'fallingblocks': 7, 'laser': 8 };
  const ColorModes = { 'white': 0, 'color': 1, 'bluegradient': 2, 'pastelgradient': 3, 'pinkgradient': 4 };
  const BgModes = { 'black': 0, 'color': 1 };
  if (!options.text) fatal('Missing text prompt for text action');
  if (!options.colorMode && options.color) options.colorMode = 'color';
  const { text, speed, textSize, screenSize } = options;
  const [ dimX, dimY ] = helpers.parseDimensions(screenSize);
  const style = helpers.parseEnum(options.style, TextStyles, 1);
  const colorMode = helpers.parseEnum(options.colorMode, ColorModes, 0);
  const color = helpers.parseColor(options.color, 'white');
  const bgMode = helpers.parseEnum(options.bgMode, BgModes, 0);
  const bgColor = helpers.parseColor(options.bgColor, 'black');
  // Convert text letters into an array of bitmaps...
  let width = 16, height = 32, jfont = jimpfonts.SANS_32_BLACK, sepSize = 0x05;
  if (+textSize === 16 || dimX === 16) 
    width = 8, height = 16, jfont = jimpfonts.SANS_16_BLACK, sepSize = 0x02;
  const letterSeperator = Buffer.from([ sepSize, 0xff, 0xff, 0xff ]);
  const font = await jimp.loadFont(jfont);
  let bitmapArr = Buffer.alloc(0);
  for (const ch of text) {
    let x = 0, y = 0;
    if ([ 'M',  'm' ].includes(ch)) x = -3;
    if ([ 'l',  'i', 'I', 't', '!', "'", '"', 'r' ].includes(ch)) x = 4;
    if ([ 'y',  'g', 'j' ].includes(ch)) y = -2;
    const image = new jimp.Jimp({ width: width + 4, height, color: 0xFFFFFFFF });
    image.print({ font, x, y, text: ch });
    image.resize({ w: width, h: height });
    //await image.write("char.png");
    let byte = 0, bitmap = [ ];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if ((x % 8) == 0)
          byte = 0;
        const pixel = image.getPixelColor(x, y);
        const onOff = (pixel != 0xFFFFFFFF ? 1 : 0);
        byte |= onOff << (x % 8);
        if ((x % 8) == 7 || x == width - 1)
          bitmap.push(byte);
      }
    }
    bitmapArr = Buffer.concat([ bitmapArr, letterSeperator, Buffer.from(bitmap) ]);
  }
  // Create packets...
  const hdrSize = 16;
  const metaSize = 14;
  const lsize = hdrSize + metaSize + bitmapArr.length;
  const meta = Buffer.alloc(metaSize);
  meta.writeInt16LE(text.length, 0);
  meta.writeUInt8(0, 2);
  meta.writeUInt8(1, 3);
  meta.writeUInt8(style || 0, 4);
  meta.writeUInt8(speed || 100, 5);
  meta.writeUInt8(colorMode || 0, 6);
  meta.writeUInt8(color.r, 7);
  meta.writeUInt8(color.g, 8);
  meta.writeUInt8(color.b, 9);
  meta.writeUInt8(bgMode || 0, 10);
  meta.writeUInt8(bgColor.r, 11);
  meta.writeUInt8(bgColor.g, 12);
  meta.writeUInt8(bgColor.b, 13);
  const packet = Buffer.concat([ meta, bitmapArr ]);
  const crc32 = zlib.crc32(packet);
  const hdr = Buffer.alloc(hdrSize);
  hdr.writeInt16LE(lsize, 0);
  hdr.writeUInt8(3, 2);
  hdr.writeUInt8(0, 3);
  hdr.writeUInt8(0, 4);  // cont.marker?
  hdr.writeInt32LE(packet.length, 5);
  hdr.writeUInt32LE(crc32, 9);
  hdr.writeUInt8(0, 13);
  hdr.writeUInt8(0, 14);
  hdr.writeUInt8(12, 15);
  const arr = Buffer.concat([ hdr, meta, bitmapArr ]);
  await device.writeData(arr);
}
scrolltext.defaultParam = 'text';

export async function setVar (device, options, vars) {
  if (!options.name) fatal('Set-Variable should have a variable name');
  if (!options.expr) fatal('Set-Variable should have an expression');
  const key = helpers.camelCase(options.name), 
    expr = options.expr;
  const names = Object.keys(vars);
  const fn = new Function(...names, `return (${expr});`);
  const value = fn(...names.map(n => vars[n]));
  if (options.export) vars.emptyOptions[key] = value;
  vars[key] = value;
}
setVar.defaultParam = 'name';

export async function sleep (device, options) {
  if (isNaN(+options.duration)) fatal('Must have a duration on sleep command');
  const timeout = +options.duration * 1000;
  await helpers.sleep(timeout);
}
sleep.defaultParam = 'duration';

export async function runScript (device, options, vars) {
  if (options.randomFile) options.file = helpers.pickRandom(options.randomFile);
  if (!options.file) fatal('Must have a script filename on script command');
  const source = fs.readFileSync(options.file, 'utf8');
  const actions = await import(import.meta.url);
  const execute = async (cmd, options) => { 
    cmd = helpers.camelCase(cmd);
    if (!Object.hasOwn(actions, cmd)) fatal('Unknown command: ' + cmd);
    helpers.logentry('Script', cmd, options)
    await actions[cmd](device, options, vars);
  }
  const imports = { fs, path, shell, helpers, jimp, jimpfonts, gifwrap, execute, vars, options, device, DEBUG };
  const fn = new Function(...Object.keys(imports), `return (async () => {${source}})();`);
  await helpers.tryCatch(async _ => fn(...Object.values(imports)));
}
runScript.defaultParam = 'file';

