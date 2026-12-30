<!-- DAFZZ BOT | Project Documentation -->

<div align="center">

# 𓆩 ᙃᴀ̷𝖿ᴢᴢ ༒ ᏴϴͲ 𓆪

### WhatsApp Multi-Device Automation Bot

**A feature-rich WhatsApp bot built with Node.js, ES Modules, and Baileys.**

<p>
  <img src="https://img.shields.io/badge/Node.js-%3E%3D22.12.0-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/WhatsApp-Multi--Device-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="WhatsApp Multi-Device">
  <img src="https://img.shields.io/badge/Runtime-Termux%20%7C%20Pterodactyl-5865F2?style=for-the-badge" alt="Runtime">
  <img src="https://img.shields.io/badge/Language-JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript">
</p>

<p>
  <a href="#overview">Overview</a> ·
  <a href="#features">Features</a> ·
  <a href="#categories">Categories</a> ·
  <a href="#installation">Installation</a> ·
  <a href="#commands">Commands</a> ·
  <a href="#configuration">Configuration</a>
</p>

</div>

---

## <a id="overview"></a>01 · Overview

**DAFZZ BOT** is a WhatsApp Multi-Device automation project powered by [Baileys](https://github.com/WhiskeySockets/Baileys). It combines chat utilities, group administration, media tools, AI integrations, entertainment, and owner-management commands in one bot.

The project is designed to run in a Node.js environment, including **Android Termux** and **Pterodactyl-based hosting**. It uses a modular command structure with native handlers and a legacy plugin collection.

> **Command catalog:** The project is presented with a catalog of approximately **2,741 commands**. The available commands can vary depending on enabled plugins, configuration, dependencies, and third-party API availability.

## <a id="features"></a>02 · Main Features

<table>
  <thead><tr><th>Feature</th><th>Description</th></tr></thead>
  <tbody>
    <tr><td><b>WhatsApp Multi-Device</b></td><td>Connects through the Baileys WhatsApp Web protocol and supports a persistent local authentication session.</td></tr>
    <tr><td><b>AI Integration</b></td><td>AI assistant and AI-related utilities configured through supported provider settings.</td></tr>
    <tr><td><b>Media Downloader</b></td><td>Media retrieval commands for supported platforms and providers.</td></tr>
    <tr><td><b>Group Management</b></td><td>Group administration, moderation, member utilities, and configurable anti-link behavior.</td></tr>
    <tr><td><b>Sticker & Maker</b></td><td>Sticker, text-effect, image-generation, and meme-related tools.</td></tr>
    <tr><td><b>Games & RPG</b></td><td>Interactive entertainment, guessing games, RPG systems, and game information.</td></tr>
    <tr><td><b>Utilities</b></td><td>Conversion, lookup, search, profile, and general-purpose helper commands.</td></tr>
    <tr><td><b>Owner & Access Control</b></td><td>Owner, premium, admin, group, and private-chat restrictions enforced by the bot's handlers.</td></tr>
    <tr><td><b>Persistent Data</b></td><td>Local database and authentication directories for bot runtime data.</td></tr>
  </tbody>
</table>

## <a id="categories"></a>03 · Command Categories

The current config.js defines **28 menu categories**. Categories without registered commands are automatically hidden from the menu.

<table>
  <thead><tr><th>No.</th><th>Category</th><th>Scope</th></tr></thead>
  <tbody>
    <tr><td>01</td><td>Main</td><td>Bot information and runtime status</td></tr>
    <tr><td>02</td><td>Group</td><td>Group management and moderation</td></tr>
    <tr><td>03</td><td>Downloader</td><td>Media downloading</td></tr>
    <tr><td>04</td><td>AI</td><td>AI assistant and generators</td></tr>
    <tr><td>05</td><td>Tools</td><td>General utilities and helper tools</td></tr>
    <tr><td>06</td><td>Sticker</td><td>Stickers, brat, and memes</td></tr>
    <tr><td>07</td><td>Maker</td><td>Text effects and image designs</td></tr>
    <tr><td>08</td><td>Search & Stalk</td><td>Search and profile lookup</td></tr>
    <tr><td>09</td><td>Cek</td><td>Checks and information lookup</td></tr>
    <tr><td>10</td><td>Convert</td><td>File and document conversion</td></tr>
    <tr><td>11</td><td>Anime</td><td>Anime-related information and utilities</td></tr>
    <tr><td>12</td><td>Game</td><td>Games and guessing activities</td></tr>
    <tr><td>13</td><td>Wiki Game</td><td>Game characters, equipment, and maps</td></tr>
    <tr><td>14</td><td>Fun</td><td>Entertainment and text-based fun</td></tr>
    <tr><td>15</td><td>Random</td><td>Random content and quotes</td></tr>
    <tr><td>16</td><td>Primbon</td><td>Traditional calculations and compatibility features</td></tr>
    <tr><td>17</td><td>Dev & Panel</td><td>Developer, GitHub, VPS, and panel utilities</td></tr>
    <tr><td>18</td><td>Channel</td><td>WhatsApp Channel utilities</td></tr>
    <tr><td>19</td><td>Broadcast</td><td>Broadcast and contact-related tools</td></tr>
    <tr><td>20</td><td>Premium</td><td>Premium-only features</td></tr>
    <tr><td>21</td><td>Music</td><td>Music, audio, and group voice-chat features</td></tr>
    <tr><td>22</td><td>RPG</td><td>Adventure, economy, and RPG profiles</td></tr>
    <tr><td>23</td><td>Store</td><td>Store, orders, and payment-related features</td></tr>
    <tr><td>24</td><td>Image & Asupan</td><td>Image and video content</td></tr>
    <tr><td>25</td><td>Info</td><td>Bot information, news, and data</td></tr>
    <tr><td>26</td><td>Islami</td><td>Quran, prayers, and prayer-time utilities</td></tr>
    <tr><td>27</td><td>Profil</td><td>User profiles and related data</td></tr>
    <tr><td>28</td><td>Owner</td><td>Owner-only management commands</td></tr>
  </tbody>
</table>

## <a id="installation"></a>04 · Installation

### Requirements

- Node.js **22.12.0 or newer**.
- npm.
- A WhatsApp account for the bot connection.
- Internet access.
- Python 3.9+ for the local Threads downloader commands (`.sssthreads`, `.threadsv2`).
- FFmpeg is recommended for Threads video audio muxing and H.264 compatibility.
- Required third-party API credentials for commands that depend on external providers.

### Run on Termux or a Linux server

~~~bash
git clone https://github.com/ubaydillahdaffa7-ops/Dafzz-Bot-New.git
cd Dafzz-Bot-New
npm install
npm start
~~~

### Run on Pterodactyl

1. Create a server with a Node.js runtime compatible with the required Node.js version.
2. Upload the project files to the server directory.
3. Make sure the project files, including package.json, are at the server root.
4. Install dependencies using the panel's install command or startup environment.
5. Set the startup command to:

~~~bash
npm run start:panel
~~~

6. Start the server and inspect the console output.

**Session migration:** If moving an existing bot installation, transfer its valid session/ directory and required local data privately. Do not publish authentication files or database contents. Keeping the original session files may allow the existing WhatsApp connection to continue, but successful reuse depends on the integrity and compatibility of those files. Do not delete the original copy until the new server has been verified.

## <a id="commands"></a>05 · Basic Commands

The default command prefix configured in config.js is a dot (.). Examples:

| Command | Purpose |
|---|---|
| .menu | Display the main menu |
| .allmenu | Display the command catalog |
| .ping | Check bot response |
| .runtime | Show runtime information |
| .owner | Display owner information |

The exact command set depends on the plugins currently loaded. Use the bot's menu to see commands available in the running instance.

## <a id="configuration"></a>06 · Configuration

The main configuration is located in **config.js**. The application also reads environment variables from **.env** when started through the scripts defined in package.json.

Common environment settings include:

| Variable | Purpose |
|---|---|
| OWNER_NUMBER | Additional owner number(s), separated by commas |
| PAIRING_NUMBER | Number used during initial WhatsApp pairing |
| AI_API_KEY | API key for the configured AI-compatible provider |
| AI_BASE_URL | AI provider base URL |
| AI_MODEL | AI model name |
| POLLINATIONS_API_KEY | Pollinations API key |
| TRUESCRAPE_API_KEY | TrueScrape API key |
| MENU_THUMBNAIL | Optional menu thumbnail path or URL |
| REPLY_IMAGE | Optional reply image path or URL |
| LEGACY_ENABLED | Set to false to disable legacy plugins |

Use the variable names expected by the code. Not every command uses an environment variable; some legacy integrations may have separate credentials or built-in defaults.

**Security:** Never commit .env, WhatsApp session files, private database files, or API secrets to a public repository. If a credential is exposed, revoke or rotate it with its provider.

## <a id="project-structure"></a>07 · Project Structure

| Path | Role |
|---|---|
| index.js | Main application entry point |
| config.js | Bot identity, settings, paths, integrations, and menu categories |
| handler.js | Native message and command handling |
| lib/ | Core libraries and runtime helpers |
| plugins/ | Native command modules |
| legacy/ | Legacy plugin system and related resources |
| database/ | Local application data and call-related state |
| session/ | WhatsApp authentication session |
| tmp/ | Temporary runtime files |
| menu.jpg | Menu image asset |
| owner.jpg | Owner image asset |

## <a id="notes"></a>08 · Important Notes

- Some commands depend on third-party APIs and may stop working when a provider changes, becomes unavailable, or requires a valid key.
- Some optional features require native dependencies or additional runtime support.
- Keep backups of the WhatsApp session and local database before updating or migrating.
- Do not share your session directory, pairing credentials, or private API keys.
- This repository is provided as a software project; use it responsibly and comply with WhatsApp and third-party service terms.

---

<div align="center">

**𓆩 ᙃᴀ̷𝖿ᴢᴢ ༒ ᏴϴͲ 𓆪**

Built with Node.js · Baileys · JavaScript

</div>
