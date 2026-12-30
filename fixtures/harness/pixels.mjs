/**
 * Compares the top left part of two screenshots, and returns the box around the pixels that differ.
 * A pixel differs when a colour is more than 8 of 255 apart. A fainter difference counts when all pixels around it
 * differ too, so that a pale area does not pass as equal and the rounding of a curve does.
 * With `shift`, a pixel may also be equal to one beside it: the page's parts then lie up to one pixel apart.
 */
export const comparePixels = (page, reference, actual, width, height, { shift = false } = {}) => page.evaluate(async ([a, b, columns, rows, near]) => {
  const pixels = async (data) => { const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode(); const canvas = new OffscreenCanvas(columns, rows); const context = canvas.getContext('2d'); context.drawImage(image, 0, 0); return context.getImageData(0, 0, columns, rows).data; };
  const [one, two] = [await pixels(a), await pixels(b)];
  const found = [];
  const apart = new Uint8Array(columns * rows);
  for (let at = 0; at < one.length; at += 4) {
    apart[at / 4] = Math.max(Math.abs(one[at] - two[at]), Math.abs(one[at + 1] - two[at + 1]), Math.abs(one[at + 2] - two[at + 2]));
  }
  const around = [-columns - 1, -columns, 1 - columns, -1, 1, columns - 1, columns, columns + 1];
  const beside = (from, to, at, limit) => around.some((step) => [0, 1, 2].every((channel) => Math.abs(from[at * 4 + channel] - to[(at + step) * 4 + channel]) <= limit));
  const moved = (at, limit) => near && beside(one, two, at, limit) && beside(two, one, at, limit);
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < columns; x += 1) {
    const at = y * columns + x;
    if (apart[at] > 8) { if (!moved(at, 8)) found.push([x, y]); }
    else if (apart[at] > 1 && x > 0 && y > 0 && x < columns - 1 && y < rows - 1 && around.every((step) => apart[at + step] > 1) && !moved(at, 1)) found.push([x, y]);
  }
  if (!found.length) return { pixels: 0 };
  const xs = found.map(([x]) => x); const ys = found.map(([, y]) => y);
  const span = (list) => list.reduce(([low, high], value) => [Math.min(low, value), Math.max(high, value)], [Infinity, -Infinity]);
  const [[left, right], [top, bottom]] = [span(xs), span(ys)];
  return { pixels: found.length, box: [left, top, right, bottom] };
}, [reference.toString('base64'), actual.toString('base64'), width, height, shift]);
