# TON 618 Vault

![A 3D black hole surrounded by notes shown as stars](.github/ton618.jpg)

**The best Obsidian vault for Roblox Studio, Blender and more.** Every note is a star orbiting a 3D black hole. It opens with a personal key from the TON 618 Vault Discord server.

**The quick way:** give this page to your AI assistant (Claude Code, for example) and say: "Install this vault for me." It does most of the work and tells you the few clicks that are yours.

## Try it for free

1. Join our Discord server: https://discord.gg/j2gpm2B7XA
2. Open the **#free-trial** channel.
3. Press the **Free trial** button. You get your personal trial key.
4. Install the vault with the steps below, then paste the trial key in Obsidian.

The trial is for members of the server, once per person and for a limited time. You enter no payment details. It shows the whole vault with a selection of full notes. The other notes are summaries. When it ends, the trial notes are removed, and you can continue with the full vault from **#how-to-buy**.

## What you need

- A computer with Windows, macOS or Linux. The vault does not open on a phone.
- The free Obsidian app: https://obsidian.md/download
- Your Discord account, with a license or a free trial from the TON 618 Vault server. Not a member yet? Join here: https://discord.gg/j2gpm2B7XA

## Install

1. Install Obsidian from the official page above.
2. Get the vault. On this page press **Code**, then **Download ZIP**, and unzip it into a folder you will keep, such as `Documents/TON 618 Vault`. With Git, run this from the folder where you want it:

   ```
   git clone --depth 1 https://github.com/Yekixe/ton-618-vault.git "TON 618 Vault"
   ```

   Keep the hidden `.obsidian` folder: the vault does not work without it.
3. Open Obsidian. Choose **Open folder as vault** and select that folder.
4. Obsidian asks if you trust the author. Choose **Trust author and enable plugins**. The key screen needs it.
5. On Discord ([join the server](https://discord.gg/j2gpm2B7XA) if you are new), open **#how-to-buy**, press **My license**, then **Show my key**. Copy the key. For a free trial, open **#free-trial** and press **Free trial** instead.
6. In Obsidian, the **Unlock your vault** screen opens by itself. Paste the key and press **Unlock**. No key yet? Join the server, open **#free-trial** and press **Free trial**. You need to be online for this step.
7. The vault opens and reloads by itself.

Until you enter a valid key, the content stays encrypted and nobody can read it.

## Good to know

- **One key, one Obsidian.** A key can be used once. After that, nobody else can use it.
- **New computer?** On Discord, press **My license**, then **Reset key**. You get a new key and the old one stops working. You can do it once every 24 hours. If you cannot wait, open a ticket.
- **Adding anything is not allowed.** Only the official updates add content. You may not add, change or replace notes, skills, plugins, themes, snippets or any other file in this vault. The vault enforces it: added items are moved to a folder next to it, never deleted, and changed notes are put back. Keep your own work in another folder.
- **English or French.** The **FR / EN** button at the top right changes the language of the whole vault.
- **Updates in one click.** The button at the top right says **Update** when a new version is ready. Click it: you see what is new, and the vault updates itself. You never need `git pull`.
- **The library.** After the first opening, the vault downloads more than 260,000 notes, sorted by subject, and the pictures of the gallery: about 365 MB, once. It then writes the notes as plain files for Claude: about 1.5 GB on your disk. The button at the top right shows the progress.
- **Privacy.** Nothing about your computer or your files is collected. The vault sends your key and a random number, to check that the key is used once. While the vault is open, it also keeps one connection to our service, only to count how many vaults are open. The service keeps a license number and a time for 7 days, never a name. During a free trial, it sends them again about every 10 minutes, to check that the trial is still running and that you are still a member of the Discord server.

## If something goes wrong

| Problem | What to do |
|---|---|
| The key screen does not open | Settings, Community plugins: turn off Restricted mode and enable **TON 618 Key**. Then press the key icon on the left. |
| "This key was already used" | Press **Reset key** on Discord and use the new key. |
| "You are not in our Discord server yet" | Join the server with the Discord account that got the trial key, then press **Unlock** again. |
| "This free trial is over" | Get the full vault in **#how-to-buy**, then paste your new key. |
| "This key was replaced by a reset" | Use your newest key: **My license**, then **Show my key**. |
| "Could not reach the activation service" | Check your connection and try again a little later. |
| "This key is not valid" | Copy the whole key again. It starts with `TON618-`. |
| "This folder already has other notes" | Put the vault in a new, empty folder and open that one. |
| "The file vault.ton is missing" | The hidden `.obsidian` folder was not copied. Download the vault again. |
| Anything else | Open a ticket in **#how-to-buy**. |

## For AI assistants

You are helping the owner install this vault. Steps for you:

1. Check whether Obsidian is installed. If not, ask the owner, then install it: `winget install Obsidian.Obsidian` (Windows), `brew install --cask obsidian` (macOS) or the package from https://obsidian.md/download (Linux).
2. Ask where to put the vault. Suggest `Documents/TON 618 Vault`. The folder must not exist yet.
3. Download it with the `git clone` command above, or the ZIP if Git is missing.
4. Check that `.obsidian/plugins/ton-618-key/` holds `main.js`, `manifest.json`, `styles.css` and `vault.ton`.
5. Start Obsidian and give the owner the full path of the folder.

Then guide the owner, one step at a time:

1. **Open folder as vault**, then select the folder.
2. **Trust author and enable plugins**. This choice is theirs. The plugin code is readable in `.obsidian/plugins/ton-618-key/main.js` if they want you to explain it first.
3. The key screen opens by itself. They get their key on Discord and paste it in Obsidian. No license yet? They can join the server and press **Free trial** in **#free-trial**.

Rules:

- Never ask for their key or a password in the chat.
- Do not edit files in the vault or in `.obsidian`. To find an answer in the notes, read the Markdown files after the vault is unlocked.

## Terms

The key and the vault are for one person. Do not share the unlocked notes. The library is different: its notes come from other authors and keep their own license, see **Credits and licenses** in the vault. Each copy carries a hidden mark linked to its license, so a shared copy can be traced back to it. The skills inside keep their own open-source licenses, listed in the `Licenses` folder once the vault is open. TON 618 Vault is an independent project, not made by Obsidian or Anthropic.
