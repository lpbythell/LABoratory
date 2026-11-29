// Thirty-two decoded playback frames of the 1.713-second projection recording.
// Reverse at each end so the two hands meet the rim without a jump cut.
const gestureFrames = new Image();
function drawEmbroidery(context, time, yaw, pitch) {
  if (!gestureFrames.src) gestureFrames.src = 'entrance/aid-gesture-loop.png';
  if (!gestureFrames.naturalWidth) return;
  const phase = Math.floor(time * 32 / 1.713333) % 62;
  const index = phase <= 31 ? phase : 62 - phase;
  context.save();
  context.rotate(.09 * Math.sin(yaw + .42));
  context.transform(1, 0, .12 * Math.sin(yaw + .42), 1 + .07 * Math.sin(pitch + .48), 0, 0);
  context.drawImage(gestureFrames, index % 4 * 256, Math.floor(index / 4) * 320, 256, 320,
    -.93, -1.16, 1.86, 2.32);
  context.restore();
}
