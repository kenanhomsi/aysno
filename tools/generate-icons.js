const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const source = path.join(__dirname, '..', 'assets', 'app-icon.svg');

const outputRoot = path.join(__dirname, '..', 'assets');
const iosDir = path.join(outputRoot, 'generated', 'ios');
const androidDir = path.join(outputRoot, 'generated', 'android');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const baseTargets = [
  { size: 1024, dest: path.join(outputRoot, 'icon.png') },
  { size: 1024, dest: path.join(outputRoot, 'adaptive-icon.png') },
  { size: 1024, dest: path.join(outputRoot, 'splash-icon.png') },
  { size: 48,   dest: path.join(outputRoot, 'favicon.png') },
];

const iosTargets = [
  { size: 1024, dest: path.join(iosDir, 'Icon-App-1024x1024.png') },
  { size: 180, dest: path.join(iosDir, 'Icon-App-60x60@3x.png') },
  { size: 167, dest: path.join(iosDir, 'Icon-App-83.5x83.5@2x.png') },
  { size: 152, dest: path.join(iosDir, 'Icon-App-76x76@2x.png') },
  { size: 120, dest: path.join(iosDir, 'Icon-App-60x60@2x.png') },
  { size: 80, dest: path.join(iosDir, 'Icon-App-40x40@2x.png') },
  { size: 76, dest: path.join(iosDir, 'Icon-App-76x76.png') },
];

const androidTargets = [
  { size: 48, dest: path.join(androidDir, 'ic_launcher_mdpi.png') },
  { size: 72, dest: path.join(androidDir, 'ic_launcher_hdpi.png') },
  { size: 96, dest: path.join(androidDir, 'ic_launcher_xhdpi.png') },
  { size: 144, dest: path.join(androidDir, 'ic_launcher_xxhdpi.png') },
  { size: 192, dest: path.join(androidDir, 'ic_launcher_xxxhdpi.png') },
  { size: 512, dest: path.join(androidDir, 'ic_launcher_playstore.png') },
];

async function generate() {
  if (!fs.existsSync(source)) {
    throw new Error(`Source SVG not found at ${source}`);
  }

  ensureDir(outputRoot);
  ensureDir(path.join(outputRoot, 'generated'));
  ensureDir(iosDir);
  ensureDir(androidDir);

  const tasks = [...baseTargets, ...iosTargets, ...androidTargets];

  for (const task of tasks) {
    await sharp(source)
      .resize(task.size, task.size)
      .png()
      .toFile(task.dest);
    console.log(`Generated ${task.dest} (${task.size}x${task.size})`);
  }

  console.log('Icon generation complete. iOS outputs in assets/generated/ios, Android outputs in assets/generated/android.');
}

generate().catch((err) => {
  console.error('Failed to generate icons:', err);
  process.exit(1);
});

