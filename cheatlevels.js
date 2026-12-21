// commands/cheatlevels.js - /cheatlevels (admins only)
const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { toggleCheat } = require('../levels');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('cheatlevels')
    .setDescription('Toggle cheat mode: every message you send levels you up (not saved)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!interaction.inGuild()) {
      return interaction.reply({ content: 'This only works in a server.', flags: MessageFlags.Ephemeral });
    }
    if (!interaction.memberPermissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({ content: 'Only admins can use this.', flags: MessageFlags.Ephemeral });
    }

    const on = toggleCheat(interaction.guildId, interaction.user.id);
    await interaction.reply({
      content: on
        ? 'Cheat mode **ON**. Every message you send now levels you up. Run /cheatlevels again to stop.'
        : 'Cheat mode **OFF**. Your cheat levels are gone (they were never saved).',
      flags: MessageFlags.Ephemeral,
    });
  },
};
