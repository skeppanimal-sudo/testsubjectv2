// messageHandler.js - reacts to messages
const { addXp, getStats } = require('./levels');

module.exports = (client) => {
  client.on('messageCreate', async (msg) => {
    if (msg.author.bot) return;

    const text = msg.content.toLowerCase();

    // Give XP for chatting
    await addXp(msg);

    // !rank shows your level
    if (text === '!rank' && msg.guild) {
      const s = getStats(msg.guild.id, msg.author.id);
      const note = s.cheating ? ' (cheat mode)' : '';
      msg.reply(`You're **level ${s.level}**${note} (${s.xpIntoLevel}/${s.xpNeeded} XP to the next level).`);
      return;
    }

    // Replies when someone @mentions the bot
    if (msg.mentions.has(client.user)) {
      msg.reply('Hi, how can I help?');
      return;
    }

    // Replies when someone says "hi skepp"
    if (text.includes('hi skepp')) {
      msg.reply('skepp is cool');
    }
  });
};
