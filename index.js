require('dotenv').config();
const { Client, GatewayIntentBits, Collection, Events } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

// Load the commands
client.commands = new Collection();
const cheat = require('./cheatlevels');
client.commands.set(cheat.data.name, cheat);
const rank = require('./rank');
client.commands.set(rank.data.name, rank);

async function registerCommands(guild) {
  try {
    await guild.commands.set(client.commands.map((c) => c.data.toJSON()));
  } catch (err) {
    console.error(`Could not register commands in ${guild.name}:`, err.message);
  }
}

client.once(Events.ClientReady, async (c) => {
  console.log(`Logged in as ${c.user.tag}`);
  for (const guild of c.guilds.cache.values()) await registerCommands(guild);
});

client.on(Events.GuildCreate, registerCommands);

require('./messageHandler')(client);
require('./interactionHandler')(client);

client.login(process.env.TOKEN);
