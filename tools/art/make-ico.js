/** Packs the small app icons into one Windows icon file: node tools/art/make-ico.js */
import { readFile, writeFile } from 'node:fs/promises';

const folder = new URL('../../assets/images/app/', import.meta.url);
const sizes = [ 16, 32, 48, 256 ];
const images = await Promise.all(sizes.map((size) => readFile(new URL(`icon-${size}.png`, folder))));
const header = Buffer.alloc(6 + 16 * sizes.length);
let offset = header.length;

header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);

images.forEach((image, i) =>
{
    const at = 6 + i * 16;

    //  A size of 256 is written as 0
    header.writeUInt8(sizes[i] % 256, at);
    header.writeUInt8(sizes[i] % 256, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(image.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += image.length;
});

await writeFile(new URL('knallermann.ico', folder), Buffer.concat([ header, ...images ]));
