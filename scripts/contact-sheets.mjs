import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const directory = 'test-results/screenshots';
const files = readdirSync(directory).filter(name => name.endsWith('.png')).sort();
for (let offset = 0; offset < files.length; offset += 6) {
  const sheet = new PNG({ width: 1100, height: 1110, colorType: 2 });
  sheet.data.fill(240);
  files.slice(offset, offset + 6).forEach((file, index) => {
    const image = PNG.sync.read(readFileSync(`${directory}/${file}`));
    for (let y = 0; y < 370; y++) for (let x = 0; x < 550; x++) {
      const source = (Math.floor(y / 370 * image.height) * image.width + Math.floor(x / 550 * image.width)) * 4;
      const target = ((Math.floor(index / 2) * 370 + y) * sheet.width + index % 2 * 550 + x) * 4;
      image.data.copy(sheet.data, target, source, source + 4);
    }
  });
  const name = `test-results/contact-sheet-${Math.floor(offset / 6) + 1}.png`;
  writeFileSync(name, PNG.sync.write(sheet));
  console.log(name, files.slice(offset, offset + 6).join(', '));
}
