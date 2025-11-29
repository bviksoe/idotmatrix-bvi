
const folder = 'assets';
const files = fs.readdirSync(folder).filter(v => v.match(/\.(png|jpg|webp)$/i));
const file = helpers.pickRandom(files);
if (!file) return console.error('No image files found in xmas-png folder?')
await execute('image' , { file: path.join(folder, file) });
