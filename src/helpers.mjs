
import * as cpr from 'node:child_process';
import * as util from 'node:util';
import { intToRGBA, cssColorToHex } from '@jimp/utils';

export const DEBUG = false;   // Write debug info on screen?


/**
 * Log error message and exit program.
 * @param {string} msg 
 * @param {string | Error} err
 * @returns {never}
 */
export function fatal (msg, err) {
  console.error(util.styleText('bgRed', 'ERROR') + ':', msg, err ? '\n' + (err.message ?? err) : '');
  process.exit(1);
}


/**
 * Log warning message.
 * @param {string} msg 
 * @param {string | Error} more More info
 */
export function warn (msg, more) {
  console.error(util.styleText('bgYellow', 'WARN') + ':', msg, more ? '\n' + more : '');
}


/**
 * Log new script execution line.
 * @param {String} title A log label.
 * @param {String} cmd The scripting command.
 * @param {any} options The options provided for the command.
 */
export function logentry (title, cmd, options) {
  util.inspect.styles.string = 'yellow';
  console.log(util.styleText('magenta', title) + ':', 
    ''.padEnd(7 - title.length, ' '),
    cmd, util.inspect(options || { }, { colors: true, compact: true, breakLength: Infinity }));
}


/**
 * Split a Buffer in chunks of `chunkSize` bytes.
 */
export function splitBuffer (buf, chunkSize = 1024) {
  const chunks = [ ];
  for (let offset = 0; offset < buf.length; offset += chunkSize) {
    chunks.push( buf.slice(offset, offset + chunkSize) );
  }
  return chunks;
}


/**
 * Parse a text in any CSS color syntax into its RGB components.
 * You can use named colors too here (red, blue, etc).
 * @param {string} color 
 * @param {string} defValue 
 * @returns {{ r: number, g: number, b: number, a: number }}
 */
export function parseColor (color, defValue = 'white') {
  if (!color) color = defValue;
  return intToRGBA( cssColorToHex(color) );
}


/**
 * Parse a time text in `HH:MM` format into its hour/minute components.
 * @param {string} time
 * @returns {[ number, number ]} Time components.
 */
export function parseTime (time, defValue = '01:00') {
  if (!time) time = defValue;
  return time.split(':').slice(0, 2).map(v => parseInt(v));
}


/**
 * Parse a text in the form `(11,22)` into its x/y positions.
 * An optional color may be added, given `(11,22,black)`.
 * @param {string} pos Input value.
 * @returns {{ x: number, y: number, color?: string }}
 */
export function parseCoordinate (pos) {
  if (typeof pos !== 'string') fatal('Position coordinate must be a string of format "(x,y)"')
  const m = pos.match(/^\(?(\d+),(\d+)(?:,(.+))?\)?$/) ?? [ 0, 0, undefined ];
  return { x: +m[1], y: +m[2], color: m[3] };
}


/**
 * Convert a string in form `32x32` into an array of the two values.
 * @param {string} value Input value.
 * @param {string} defValue Default value.
 * @returns {[ number,number ]}
 */
export function parseDimensions (value, defValue = '32x32') {
  return (value ?? defValue).split('x').slice(0, 2).map(v => parseInt(v));
}


/**
 * Convert input value to a defined enum value.
 * @param {string} value Input value.
 * @param {Object} EnumValues Object with enum key/value representations.
 * @param {number} defValue Default value.
 * @returns {number} The enum value.
 */
export function parseEnum (value, EnumValues, defValue = 0) {
  if (value && isNaN(+value) && !(value in EnumValues)) warn('Unknown enum value: ' + value);
  return EnumValues[value] ?? (isNaN(+value) ? defValue : +value);
}


/**
 * Verify an FFMPEG scaling algorithm name.
 * Allow the filename to have been encoded with the algorithm name.
 * @see https://trac.ffmpeg.org/wiki/Scaling
 * @param {string} name A known FFMPEG scaling algorithm 
 * @param {string} file Source GIF filename
 * @returns {string}
 */
export function parseScalingAlgorithm (name, file) {
  const ScalingNames = [ 'lanczos', 'neighbor', 'bilinear', 'bicubic', 'bicublin', 'area', 'gauss', 'spline' ];
  if (name && !ScalingNames.includes(name)) warn('Unknown FFMPEG scaling algorithm name: ' + name);
  const infile = ScalingNames.find(v => file.includes(`-scale-${v}`));
  return name || infile || 'neighbor';
}


/** 
 * Convert a color in 0xRRGGBBAA format to its RGB components 
 */
export function colorToRGB (intColor) {
  return intToRGBA(intColor);
}


/**
 * Pick a random entry in the supplied list.
 * @template T
 * @param {T[]} arr
 * @returns {T} A randomly selected element from the array.
 */
export function pickRandom (arr) {
  return arr[ Math.random() * arr.length | 0 ];
}


/**
 * Convert a string into "camel-case".
 * This converts a string "a-small-test" into "aSmallTest".
 * @param {string} name 
 * @returns {string}
 */
export function camelCase (name) {
  return name.replace(/-([a-z])/g, (_, p1) => p1.toUpperCase());
}


/**
 * Clamp a value between a minimum and a maximum value.
 * @param {number} value 
 * @param {number} min 
 * @param {number} max 
 * @returns {number} The clamped number.
 */
export function clamp (value, min, max) {
  if (isNaN(value)) value = 0;
  return Math.max(min, Math.min(value, max));
}


/**
 * Wrap a lambda in a try/catch with error logging.
 * @param {function} fn 
 */
export async function tryCatch (fn) {
  try { await fn() }
  catch (err) { warn(err.message, err) }
}


/**
 * Parse a command line string into its component.
 * This takes into account any single/double quotes.
 * @param {string} s 
 * @returns {Array<string>} A list of commandline parts
 */
export function splitCmd (s) {
  const out = [ ];
  let cur = '', q = null, esc = false;
  for (let c of s) {
    if (esc) { cur += c; esc = false; continue; }
    if (c === '\\') { esc = true; continue; }
    if (q) {
      if (c === q) { q = null; continue; }
      cur += c; continue;
    }
    if (c === '"' || c === "'") { q = c; continue; }
    if (/\s/.test(c)) { if (cur) { out.push(cur); cur = ''; } continue; }
    cur += c;
  }
  if (cur) out.push(cur);
  if (q) fatal('Unterminated quote');
  return out;
}


/**
 * Ensure that FFMPEG executable is available in system PATH.
 */
export async function ensureFFMPEG () {
  try { await util.promisify(cpr.execFile)('ffmpeg', [ '-version' ]) }
  catch (err) { fatal('Make sure FFMPEG utility is in path') }
}


/**
 * Async version of `setTimeout()`.
 * @param {number} timeout Timeout in milliseconds.
 */
export async function sleep (timeout) {
  return new Promise(resolved => setTimeout(resolved, timeout));
}


const BoolOptions = new Set([ 'flip', 'raw', 'showDate', 'hours24', 'export' ]);
const ArrayOptions = new Set([ 'colors', 'coords', 'files', 'randomFile' ]);

/**
 * Parse a list of command line components, and splits them into an
 * options map (where all --options are stored as kw), and an action
 * command (the first argument). Options are stored with camel-cased
 * as key names.
 * @param {string[]} args A command line parsed with splitCmd() or process.argv
 * @param {any} vars 
 * @returns {{ cmd: string, options: Record<string, String[] | string | boolean> }}
 */
export function parseArgs (args, vars, actions) {
  const cmd = camelCase( args.shift() );
  if (!Object.hasOwn(actions, cmd)) fatal('Unknown command: ' + cmd);
  const options = Object.assign({ }, vars.emptyOptions);
  let lastOpt = '';
  for (let idx = 0; idx < args.length; ) {
    let optName = args[idx++];
    if (!optName.startsWith('--')) {
      if (idx === 1 && optName.match(/^-[a-z]/))
        fatal('Use --option syntax, not -option, for: ' + cmd);
      if (idx === 1 && actions[cmd].defaultParam) {
        options[actions[cmd].defaultParam] = optName;
        continue;
      }
      if (ArrayOptions.has(lastOpt)) {
        options[lastOpt].push(optName);
        continue;
      }
      fatal('Expected --option on command-line, not value: ' + optName);
    }
    optName = camelCase( optName.slice(2) );
    if (BoolOptions.has(optName)) 
      options[optName] = true;
    else {
      let value = args[idx++];
      if (value === undefined) 
        continue;
      value.includes('$') && Object.entries(vars).forEach(([ key, val ]) => 
        value = value.replaceAll(`$${key.toUpperCase()}$`, String(val)));
      if (ArrayOptions.has(optName)) 
        (options[optName] ??= [ ]).push(value);
      else 
        options[optName] = value;
    }
    lastOpt = optName;
  }
  return { cmd, options };
}
