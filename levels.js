// levels.js - XP, levels, level-up messages and role rewards
const fs = require('fs');
const path = require('path');
const config = require('./config');

const DATA_FILE = path.join(__dirname, 'levels.json');

let data = {};
try {
  data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
} catch {
  data = {};
}

const cooldowns = new Map();
// Cheat mode levels live in memory only and are never written to levels.json
const cheaters = new Map();

function save() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('Could not save levels.json:', err.message);
  }
}

// XP needed to go from `level` to `level + 1`. It gets much harder every level:
// 0->1 = 100, 1->2 = 400, 4->5 = 2500, 9->10 = 10000, 29->30 = 90000
function xpForNextLevel(level) {
  return 100 * (level + 1) ** 2;
}

function levelFromTotalXp(totalXp) {
  let xp = totalXp;
  let level = 0;
  while (xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level++;
  }
  return { level, xpIntoLevel: xp, xpNeeded: xpForNextLevel(level) };
}

function getStats(guildId, userId) {
  const cheatLevel = cheaters.get(`${guildId}-${userId}`);
  if (cheatLevel !== undefined) {
    return { level: cheatLevel, xpIntoLevel: 0, xpNeeded: xpForNextLevel(cheatLevel), cheating: true };
  }
  const total = data[guildId]?.[userId] ?? 0;
  return { ...levelFromTotalXp(total), cheating: false };
}

// Position on the server leaderboard by total XP (1 = top). null if the user has no XP yet.
function getRank(guildId, userId) {
  const guild = data[guildId];
  if (!guild || guild[userId] === undefined) return null;
  const sorted = Object.entries(guild).sort((a, b) => b[1] - a[1]);
  return sorted.findIndex(([id]) => id === userId) + 1;
}

// Turns cheat mode on/off for a user. Returns true if it is now ON.
function toggleCheat(guildId, userId) {
  const key = `${guildId}-${userId}`;
  if (cheaters.has(key)) {
    cheaters.delete(key);
    return false;
  }
  const real = levelFromTotalXp(data[guildId]?.[userId] ?? 0).level;
  cheaters.set(key, real);
  return true;
}

async function giveRoles(member, level) {
  if (!member) return;
  for (const [reqLevel, roleId] of Object.entries(config.LEVEL_ROLES)) {
    if (level >= Number(reqLevel) && !member.roles.cache.has(roleId)) {
      try {
        await member.roles.add(roleId, `Reached level ${reqLevel}`);
      } catch (err) {
        console.error(`Could not give role ${roleId} (level ${reqLevel}):`, err.message);
      }
    }
  }
}

async function celebrate(msg, level) {
  try {
    const channel = await msg.client.channels.fetch(config.LEVEL_UP_CHANNEL_ID);
    await channel.send(`${msg.author} has reached level **${level}**. GG!`);
  } catch (err) {
    console.error('Could not send level-up message:', err.message);
  }
  await giveRoles(msg.member, level);
}

async function addXp(msg) {
  if (!msg.guild) return;

  const key = `${msg.guild.id}-${msg.author.id}`;

  // Cheat mode: every message = a level up, nothing is saved
  if (cheaters.has(key)) {
    const newLevel = cheaters.get(key) + 1;
    cheaters.set(key, newLevel);
    await celebrate(msg, newLevel);
    return;
  }

  const now = Date.now();
  if (now - (cooldowns.get(key) ?? 0) < config.COOLDOWN_MS) return;
  cooldowns.set(key, now);

  const guildId = msg.guild.id;
  const userId = msg.author.id;
  const before = levelFromTotalXp(data[guildId]?.[userId] ?? 0).level;

  data[guildId] ??= {};
  data[guildId][userId] =
    (data[guildId][userId] ?? 0) +
    Math.floor(Math.random() * (config.XP_MAX - config.XP_MIN + 1)) +
    config.XP_MIN;
  save();

  const after = levelFromTotalXp(data[guildId][userId]).level;
  if (after > before) await celebrate(msg, after);
}

module.exports = { addXp, getStats, getRank, toggleCheat, xpForNextLevel };
