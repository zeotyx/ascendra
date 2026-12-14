export function instruments(m, t, land, p, rpm) {
  m.setTransform(1, 0, 0, 1, 0, 0);
  m.fillStyle = "#19232c";
  m.fillRect(0, 0, 358, 194);
  m.save();
  m.translate(179, 97);
  m.scale(1.34, 1.34);
  m.translate(-p.x, -p.z);
  if (land.mini) m.drawImage(land.mini, -1700, -1700, 3400, 3400);
  if (land.water) {
    m.fillStyle = "#235477";
    m.fillRect(-land.span + 8, p.z - 100, land.span - 16, 200);
  }
  for (let [x, z, w, d, k] of land.mini ? [] : land.plan) {
    if (Math.abs(x - p.x) > 140 + w / 2 || Math.abs(z - p.z) > 83 + d / 2)
      continue;
    if (
      [
        "crown",
        "spray",
        "branchVolume",
        "farCrown",
        "alpineA",
        "alpineB",
      ].includes(k)
    ) {
      m.fillStyle = "#396055";
      m.beginPath();
      m.arc(x, z, 2.4, 0, Math.PI * 2);
      m.fill();
      continue;
    }
    let road = k === "road";
    m.fillStyle = road ? "#83939f" : "#33424f";
    m.fillRect(x - w / 2, z - d / 2, w, d);
    if (road) {
      m.fillStyle = "#5e7180";
      m.fillRect(x - w / 2 + 1, z - d / 2 + 1, w - 2, d - 2);
    }
  }
  m.restore();
  m.save();
  m.translate(179, 97);
  m.rotate(p.h);
  m.fillStyle = "#ffcd2b";
  m.strokeStyle = "#121923";
  m.lineWidth = 4;
  let arrow = new Path2D("M0 -21 L14 16 L0 10 L-14 16Z");
  m.stroke(arrow);
  m.fill(arrow);
  m.restore();
  m.fillStyle = "#111b26dd";
  m.fillRect(9, 8, 99, 32);
  m.fillStyle = "white";
  m.font = "600 18px system-ui";
  const degrees = Math.round((((p.h * 180) / Math.PI) % 360) + 360) % 360;
  const compass = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  m.fillText(
    compass[Math.round(degrees / 45) % 8] + " " + degrees + "°",
    15,
    30,
  );
  m.strokeStyle = "#fff";
  m.lineWidth = 2;
  m.beginPath();
  m.moveTo(274, 173);
  m.lineTo(274, 179);
  m.lineTo(341, 179);
  m.lineTo(341, 173);
  m.stroke();
  m.font = "16px system-ui";
  m.fillText("50 m", 288, 171);
  t.setTransform(2, 0, 0, 2, 202, 193);
  t.clearRect(-101, -97, 202, 154);
  for (let i = 0; i < 91; i++) {
    let a = Math.PI * (0.86 + (i / 90) * 1.28),
      x = Math.cos(a),
      y = Math.sin(a);
    let tick = i % 10 === 0;
    t.strokeStyle =
      i > 77 ? "#fd6241" : i < rpm / 100 ? "#ffcd31" : "#ffffff98";
    t.lineWidth = tick ? 2 : 1.13;
    t.beginPath();
    t.moveTo(x * 90, y * 90);
    t.lineTo(x * (tick ? 77 : 84), y * (tick ? 77 : 84));
    t.stroke();
    if (tick) {
      t.fillStyle = "white";
      t.textAlign = "center";
      t.font = "600 10px system-ui";
      t.fillText(i / 10, x * 67, y * 67 + 3);
    }
  }
  t.strokeStyle = "#ffce36";
  t.lineWidth = 3.5;
  t.beginPath();
  t.arc(
    0,
    0,
    94,
    0.86 * Math.PI,
    (0.86 + 1.28 * Math.min(1, rpm / 9000)) * Math.PI,
  );
  t.stroke();
}
