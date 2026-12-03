const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const MIPMAP_SIZES = {
  'mipmap-mdpi': 48,
  'mipmap-hdpi': 72,
  'mipmap-xhdpi': 96,
  'mipmap-xxhdpi': 144,
  'mipmap-xxxhdpi': 192,
};

const FOREGROUND_SIZES = {
  'mipmap-mdpi': 108,
  'mipmap-hdpi': 162,
  'mipmap-xhdpi': 216,
  'mipmap-xxhdpi': 324,
  'mipmap-xxxhdpi': 432,
};

async function generateAndroidIcons() {
  const rootDir = path.join(__dirname, '..');
  const resDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'res');
  if (!fs.existsSync(resDir)) {
    console.warn('Android res directory not found. Run "npx cap add android" first.');
    process.exit(0);
  }

  const crestPath = path.join(rootDir, 'public', 'assets', 'aistudio', '17525715352913_37e341b6.png');
  const fallbackSvgPath = path.join(rootDir, 'public', 'icon.svg');
  const sourcePath = fs.existsSync(crestPath) ? crestPath : fallbackSvgPath;
  const sourceBuffer = fs.readFileSync(sourcePath);

  console.log('Generating Android mipmap launcher icons from:', path.basename(sourcePath));

  // Royal Navy canvas (#172E50) with centered Sekolah Rakyat emblem
  for (const [folder, size] of Object.entries(MIPMAP_SIZES)) {
    const outDir = path.join(resDir, folder);
    fs.mkdirSync(outDir, { recursive: true });

    const innerSize = Math.round(size * 0.72);
    const resizedLogo = await sharp(sourceBuffer)
      .resize(innerSize, innerSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();

    const launcherBuffer = await sharp({
      create: {
        width: size,
        height: size,
        channels: 4,
        background: { r: 23, g: 46, b: 80, alpha: 1 },
      },
    })
      .composite([{ input: resizedLogo, gravity: 'center' }])
      .png()
      .toBuffer();

    await sharp(launcherBuffer).toFile(path.join(outDir, 'ic_launcher.png'));

    // Round icon mask
    const circleMask = Buffer.from(
      `<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`
    );
    await sharp(launcherBuffer)
      .composite([{ input: circleMask, blend: 'dest-in' }])
      .png()
      .toFile(path.join(outDir, 'ic_launcher_round.png'));
  }

  for (const [folder, size] of Object.entries(FOREGROUND_SIZES)) {
    const outDir = path.join(resDir, folder);
    fs.mkdirSync(outDir, { recursive: true });
    const innerSize = Math.round(size * 0.58);
    const resizedLogo = await sharp(sourceBuffer)
      .resize(innerSize, innerSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();

    await sharp({
      create: {
        width: size,
        height: size,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .composite([{ input: resizedLogo, gravity: 'center' }])
      .png()
      .toFile(path.join(outDir, 'ic_launcher_foreground.png'));
  }

  // Generate clean Android Splash Screen drawable
  const splashDirs = ['drawable', 'drawable-port-hdpi', 'drawable-port-xhdpi', 'drawable-port-xxhdpi'];
  const splashLogo = await sharp(sourceBuffer)
    .resize(320, 320, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  for (const d of splashDirs) {
    const targetDir = path.join(resDir, d);
    if (fs.existsSync(targetDir)) {
      await sharp({
        create: {
          width: 1080,
          height: 1920,
          channels: 4,
          background: { r: 23, g: 46, b: 80, alpha: 1 },
        },
      })
        .composite([{ input: splashLogo, gravity: 'center' }])
        .png()
        .toFile(path.join(targetDir, 'splash.png'));
    }
  }

  console.log('Android Studio icons & splash screens generated successfully!');
}

generateAndroidIcons().catch((err) => {
  console.error('Failed to generate Android icons:', err);
  process.exit(1);
});
