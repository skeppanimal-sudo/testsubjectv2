// rank.js - /rank command: draws a rank card image
const fs = require('fs');
const path = require('path');
const { SlashCommandBuilder, AttachmentBuilder, MessageFlags } = require('discord.js');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const { getStats, getRank } = require('./levels');

const WIDTH = 1100;
const HEIGHT = 320;
const ORANGE = '#FF7A1A';
const CYAN = '#4DD9E8';

// Looks for a file in the main folder (or an assets folder if you have one). Case doesn't matter.
function findFile(regex) {
  for (const dir of [__dirname, path.join(__dirname, 'assets')]) {
    try {
      const found = fs.readdirSync(dir).find((n) => regex.test(n));
      if (found) return path.join(dir, found);
    } catch {
      /* folder doesn't exist, that's fine */
    }
  }
  return null;
}

// Fonts: Orbitron-Bold.ttf and Orbitron-ExtraBold.ttf next to this file
for (const [regex, family] of [
  [/^orbitron-bold\.(ttf|otf)$/i, 'Orbitron'],
  [/^orbitron-extrabold\.(ttf|otf)$/i, 'OrbitronExtra'],
]) {
  const file = findFile(regex);
  if (!file) {
    console.error(`[rank] Font for "${family}" NOT FOUND. Files in the bot folder: ${fs.readdirSync(__dirname).join(', ')}`);
  } else if (!GlobalFonts.registerFromPath(file, family)) {
    console.error(`[rank] Could not load font file ${path.basename(file)}`);
  } else {
    console.log(`[rank] Loaded font ${path.basename(file)}`);
  }
}

const bold = (size) => `${size}px Orbitron, sans-serif`;
const extra = (size) => `${size}px OrbitronExtra, Orbitron, sans-serif`;
const fmt = (n) => Number(n).toLocaleString('en-US');

// Background image: any file called rank-bg.png (.jpg / .webp also work)
let cachedBg = null;
async function getBackground() {
  if (cachedBg) return cachedBg;
  const file = findFile(/^rank-bg.*\.(png|jpe?g|webp)$/i);
  if (!file) {
    console.warn(`[rank] Background NOT FOUND (name it rank-bg.png). Files in the bot folder: ${fs.readdirSync(__dirname).join(', ')}`);
    return null;
  }
  try {
    cachedBg = await loadImage(file);
    console.log(`[rank] Loaded background ${path.basename(file)}`);
  } catch (err) {
    console.error(`[rank] Could not load background ${path.basename(file)}:`, err.message);
  }
  return cachedBg;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// Draws the image so it fills the whole canvas without stretching
function drawCover(ctx, img, w, h) {
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

// Builds the card and returns a PNG buffer
function renderCard({ name, avatar, bg, level, rank, xpIntoLevel, xpNeeded, cheating }) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  // Background
  if (bg) {
    drawCover(ctx, bg, WIDTH, HEIGHT);
  } else {
    const g = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    g.addColorStop(0, '#23263a');
    g.addColorStop(1, '#0d0e14');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  // Dark rounded box
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  roundRect(ctx, 30, 30, WIDTH - 60, HEIGHT - 60, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  roundRect(ctx, 30, 30, WIDTH - 60, HEIGHT - 60, 18);
  ctx.stroke();

  // Avatar with orange ring
  const cx = 150;
  const cy = 160;
  const r = 88;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  if (avatar) {
    ctx.drawImage(avatar, cx - r, cy - r, r * 2, r * 2);
  } else {
    ctx.fillStyle = '#2b2d31';
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 6;
  ctx.stroke();

  const x0 = 280;
  const right = 1030;
  ctx.textBaseline = 'middle';

  // Username (shrinks to fit)
  const maxNameWidth = right - x0 - (cheating ? 190 : 0);
  let size = 46;
  ctx.font = extra(size);
  while (ctx.measureText(name).width > maxNameWidth && size > 18) {
    size -= 1;
    ctx.font = extra(size);
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.fillText(name, x0, 82);

  if (cheating) {
    ctx.font = bold(18);
    ctx.fillStyle = ORANGE;
    ctx.textAlign = 'right';
    ctx.fillText('CHEAT MODE', right, 82);
  }

  // Labels
  ctx.font = bold(20);
  ctx.fillStyle = '#BBBBBB';
  ctx.textAlign = 'left';
  ctx.fillText('Level', x0, 138);
  ctx.fillText('Rank', x0 + 200, 138);

  // Big values
  ctx.font = extra(54);
  ctx.fillStyle = ORANGE;
  ctx.fillText(String(level), x0, 188);
  ctx.fillStyle = CYAN;
  ctx.fillText(rank ? `#${rank}` : 'N/A', x0 + 200, 188);

  // XP text on the right
  ctx.textAlign = 'right';
  ctx.font = bold(18);
  ctx.fillStyle = '#BBBBBB';
  ctx.fillText(`${fmt(xpNeeded - xpIntoLevel)} XP left`, right, 142);
  ctx.font = extra(26);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`${fmt(xpIntoLevel)} / ${fmt(xpNeeded)} XP`, right, 184);

  // Level bar
  const barX = x0;
  const barY = 226;
  const barW = right - x0;
  const barH = 28;
  const progress = Math.max(0, Math.min(1, xpIntoLevel / xpNeeded));

  ctx.fillStyle = '#1E1F22';
  roundRect(ctx, barX, barY, barW, barH, barH / 2);
  ctx.fill();

  if (progress > 0) {
    ctx.save();
    roundRect(ctx, barX, barY, barW, barH, barH / 2);
    ctx.clip();
    const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    grad.addColorStop(0, ORANGE);
    grad.addColorStop(1, '#FFB347');
    ctx.fillStyle = grad;
    ctx.fillRect(barX, barY, barW * progress, barH);
    ctx.restore();
  }

  return canvas.toBuffer('image/png');
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rank')
    .setDescription('Show your level card (or someone else\'s)')
    .addUserOption((o) => o.setName('user').setDescription('Whose card to show').setRequired(false)),

  async execute(interaction) {
    if (!interaction.inGuild()) {
      return interaction.reply({ content: 'This only works in a server.', flags: MessageFlags.Ephemeral });
    }

    await interaction.deferReply();

    const user = interaction.options.getUser('user') ?? interaction.user;
    const member = interaction.options.getMember('user') ?? interaction.member;

    if (user.bot) return interaction.editReply("Bots don't have levels.");

    const stats = getStats(interaction.guildId, user.id);
    const rank = getRank(interaction.guildId, user.id);

    let avatar = null;
    try {
      avatar = await loadImage((member ?? user).displayAvatarURL({ extension: 'png', size: 256 }));
    } catch (err) {
      console.error('Could not load avatar:', err.message);
    }

    const buffer = renderCard({
      name: member?.displayName ?? user.username,
      avatar,
      bg: await getBackground(),
      level: stats.level,
      rank,
      xpIntoLevel: stats.xpIntoLevel,
      xpNeeded: stats.xpNeeded,
      cheating: stats.cheating,
    });

    await interaction.editReply({ files: [new AttachmentBuilder(buffer, { name: 'rank.png' })] });
  },

  renderCard, // exported so it can be tested
  getBackground,
};
