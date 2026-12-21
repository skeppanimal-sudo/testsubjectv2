// config.js - all the settings in one place
module.exports = {
  // Channel where level-up messages are sent
  LEVEL_UP_CHANNEL_ID: '1584341602917294142',

  // XP settings
  COOLDOWN_MS: 60 * 1000, // you can only earn XP once per minute
  XP_MIN: 15,
  XP_MAX: 25,

  // level: role ID (you get the role when you reach that level)
  LEVEL_ROLES: {
    5: '1584356768362799255',
    10: '1584356803012075531',
    15: '1584356829033533480',
    20: '1584356856103440495',
    25: '1584356904996442132',
    30: '1584356931722813520',
    40: '1584356954132840468',
    50: '1584356978673852549',
  },
};
