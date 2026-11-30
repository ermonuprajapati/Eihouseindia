const fs = require('fs');
const xml = fs.readFileSync('C:/Users/Monu/Downloads/A000066-cad-files/UNO-TH_Rev3e.brd', 'utf8');

// Dimension layer 20
const wireRegex = /<wire x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" width="([^"]+)" layer="20"(?:\s+curve="([^"]+)")?\/>/g;
let m;
console.log('--- DIMENSION WIRES (LAYER 20) ---');
while ((m = wireRegex.exec(xml)) !== null) {
  console.log({ x1: m[1], y1: m[2], x2: m[3], y2: m[4], curve: m[6] });
}

// Holes
const holeRegex = /<hole x="([^"]+)" y="([^"]+)" drill="([^"]+)"\/>/g;
console.log('--- HOLES ---');
while ((m = holeRegex.exec(xml)) !== null) {
  console.log({ x: m[1], y: m[2], drill: m[3] });
}

// Major elements
const elemRegex = /<element name="([^"]+)" library="([^"]+)" package="([^"]+)" value="([^"]*)" x="([^"]+)" y="([^"]+)"(?:\s+rot="([^"]+)")?/g;
console.log('--- ELEMENTS ---');
const elements = [];
while ((m = elemRegex.exec(xml)) !== null) {
  elements.push({ name: m[1], pkg: m[3], val: m[4], x: parseFloat(m[5]), y: parseFloat(m[6]), rot: m[7] || 'R0' });
}
console.log(JSON.stringify(elements, null, 2));
