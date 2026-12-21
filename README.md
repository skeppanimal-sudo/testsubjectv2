# My Discord Bot

Features: replies when pinged, "hi skepp" reply, XP/levels, level-up announcements, role rewards, `!rank`, and `/cheatlevels` (admin only).

## Setup (local)
1. Create a bot at https://discord.com/developers/applications and copy its token.
2. On the **Bot** tab, turn on **Message Content Intent**.
3. Copy `.env.example` to `.env` and paste your token.
4. `npm install` then `npm start`.

## Inviting the bot
In **OAuth2 > URL Generator** tick the scopes `bot` and `applications.commands`, and the permissions
View Channels, Send Messages and **Manage Roles**.

**Important:** in Server Settings > Roles, drag the bot's role *above* all the level roles,
otherwise it can't hand them out.

## Hosting
Set an environment variable called `TOKEN` on your host with your bot token (don't upload `.env`).
Start command: `npm start` (Node 18 or newer).

Note: XP is stored in `levels.json`. If your host wipes files on restart/redeploy, XP resets.

## Settings
Everything (level-up channel, role IDs, XP amounts, cooldown) is in `config.js`.
The level difficulty is the `xpForNextLevel` function in `levels.js`.

## Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/my-bot.git
git push -u origin main
```
Never commit your `.env` file or token.
