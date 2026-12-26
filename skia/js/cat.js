/* The picture that is in the candy before you put in your own: a ginger cat. 512 x 512. */
const TAU = Math.PI * 2;
export function drawCat(c) {
  c.lineCap = c.lineJoin = 'round';
  const choc = '#4a2119',
    gin = '#f3a03a';
  const head = () => {
    c.beginPath();
    c.moveTo(96, 120);
    c.quadraticCurveTo(86, 64, 122, 78);
    c.quadraticCurveTo(168, 100, 196, 132);
    c.quadraticCurveTo(256, 116, 316, 132);
    c.quadraticCurveTo(344, 100, 390, 78);
    c.quadraticCurveTo(426, 64, 416, 120);
    c.quadraticCurveTo(414, 170, 424, 220);
    c.bezierCurveTo(462, 330, 380, 430, 256, 430);
    c.bezierCurveTo(132, 430, 50, 330, 88, 220);
    c.quadraticCurveTo(98, 170, 96, 120);
    c.closePath();
  };
  head();
  c.fillStyle = gin;
  c.fill();
  c.strokeStyle = choc;
  c.lineWidth = 20;
  c.stroke();
  c.fillStyle = '#fff3e0';
  c.beginPath();
  c.ellipse(256, 342, 92, 62, 0, 0, TAU);
  c.fill(); // muzzle
  c.strokeStyle = '#c9611a';
  c.lineWidth = 20;
  for (const [x, y] of [
    [256, 176],
    [214, 170],
    [298, 170],
  ]) {
    c.beginPath();
    c.moveTo(x, y - 14);
    c.lineTo(x, y + 20);
    c.stroke();
  }
  c.fillStyle = '#ee5f74';
  for (const x of [128, 384]) {
    c.beginPath();
    c.ellipse(x, 318, 32, 24, 0, 0, TAU);
    c.fill();
  } // cheeks
  c.fillStyle = choc;
  for (const x of [178, 334]) {
    c.beginPath();
    c.ellipse(x, 256, 25, 33, 0, 0, TAU);
    c.fill();
  }
  c.fillStyle = '#fffdf8';
  for (const x of [186, 342]) {
    c.beginPath();
    c.arc(x, 243, 9.5, 0, TAU);
    c.fill();
  }
  c.fillStyle = '#d8203f';
  c.beginPath();
  c.ellipse(256, 312, 21, 15, 0, 0, TAU);
  c.fill();
  c.strokeStyle = choc;
  c.lineWidth = 15;
  c.beginPath();
  c.moveTo(256, 322);
  c.quadraticCurveTo(252, 366, 212, 354);
  c.moveTo(256, 322);
  c.quadraticCurveTo(260, 366, 300, 354);
  c.stroke();
}
