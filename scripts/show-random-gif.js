
const folder = 'assets';
const files = fs.readdirSync(folder).filter(v => v.match(/\.(gif)$/i));
const file = helpers.pickRandom(files);
if (!file) return console.error('No image files found in xmas-gif folder?')
await execute('gif' , { file: path.join(folder, file) });
