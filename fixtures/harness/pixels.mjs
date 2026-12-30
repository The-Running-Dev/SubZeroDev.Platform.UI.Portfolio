/** Compares the top left part of two screenshots, and returns the box around the pixels that differ. */
export const comparePixels = (page, reference, actual, width, height) => page.evaluate(async ([a, b, columns, rows]) => {
  const pixels = async (data) => { const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode(); const canvas = new OffscreenCanvas(columns, rows); const context = canvas.getContext('2d'); context.drawImage(image, 0, 0); return context.getImageData(0, 0, columns, rows).data; };
  const [one, two] = [await pixels(a), await pixels(b)];
  const found = [];
  for (let at = 0; at < one.length; at += 4) if (Math.max(...[0, 1, 2].map((channel) => Math.abs(one[at + channel] - two[at + channel]))) > 8) found.push([(at / 4) % columns, Math.floor(at / 4 / columns)]);
  if (!found.length) return { pixels: 0 };
  const xs = found.map(([x]) => x); const ys = found.map(([, y]) => y);
  const span = (list) => list.reduce(([low, high], value) => [Math.min(low, value), Math.max(high, value)], [Infinity, -Infinity]);
  const [[left, right], [top, bottom]] = [span(xs), span(ys)];
  return { pixels: found.length, box: [left, top, right, bottom] };
}, [reference.toString('base64'), actual.toString('base64'), width, height]);
