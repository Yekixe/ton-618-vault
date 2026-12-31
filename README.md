# TON 618 Vault

![A 3D black hole surrounded by notes shown as stars](.github/ton618.jpg)

**The best Obsidian vault for Roblox Studio, Blender and more.** Every note is a star orbiting a 3D black hole. It opens with a personal key from the TON 618 Vault Discord server.

**The quick way:** give this page to your AI assistant (Claude Code, for example) and say: "Install this vault for me." It does most of the work and tells you the few clicks that are yours.

## Three versions

| Version | Library notes | Notes Claude can open | Price |
|---|---:|---|---|
| **Free** | 70,342 | 1,000 every 24 hours | Free, no time limit |
| **Premium** | 250,356 | 5,000 every 24 hours | €20, paid once |
| **Premium Plus** | 450,312 | No limit | €30, paid once |

Every version gives Claude all the skills and all the guides, with the whole interface and every update. Only the library changes. The reading limit counts the library notes that Claude opens. For one request it often opens thirty to a hundred and twenty of them, most of them very short, and each opening counts, also when a note is opened again. The skills and the guides never count.

**You explore, Claude reads.** In Obsidian you see the black hole, the subjects, the titles and the number of notes, and you can search all of it. The text of the notes stays on our service: only your Claude opens them, to create what you ask.

**Claude works with every version.** It searches the whole library of your version with one command, which is explained in the vault, and opens the notes it needs. Searching does not count, only opening a note does.

## What is inside

- **12,036 notes written for this vault:** 3,592 guides about Roblox, Blender, sound, effects, interface and game design, and 8,444 study cards with a question and its answer. They are in every version.
- **324 skills and 54 guides** that tell Claude how to work with you. They are in every version too.
- **A sorted reference library:** the official Roblox docs, the Blender manual, open source code and the best answers of Stack Exchange. Each note keeps its source and its license.
- **One search for all of it,** in an interface in English and French.

To get your free key:

1. Join our Discord server: https://discord.gg/j2gpm2B7XA
2. Open the **#free-access** channel.
3. Press the **Free access** button. You get your personal key.
4. Install the vault with the steps below, then paste the key in Obsidian.

Free access is for members of the server. You enter no payment details. To get more notes later, open **#how-to-buy**: your key stays the same, and Claude can read the new notes right away.

## What you need

- A computer with Windows, macOS or Linux. The vault does not open on a phone.
- The free Obsidian app: https://obsidian.md/download
- Claude Code, or another AI assistant that can run a command on your computer, with Python 3: https://www.python.org/downloads/
- An internet connection each time Claude reads a note.
- Your Discord account, with a free or paid key from the TON 618 Vault server. Not a member yet? Join here: https://discord.gg/j2gpm2B7XA

## Install

1. Install Obsidian from the official page above.
2. Get the vault. On this page press **Code**, then **Download ZIP**, and unzip it into a folder you will keep, such as `Documents/TON 618 Vault`. With Git, run this from the folder where you want it:

   ```
   git clone --depth 1 https://github.com/Yekixe/ton-618-vault.git "TON 618 Vault"
   ```

   Keep the hidden `.obsidian` folder: the vault does not work without it.
3. Open Obsidian. Choose **Open folder as vault** and select that folder.
4. Obsidian asks if you trust the author. Choose **Trust author and enable plugins**. The key screen needs it.
5. On Discord ([join the server](https://discord.gg/j2gpm2B7XA) if you are new), open **#free-access** and press **Free access**. Already have a license? Open **#how-to-buy**, press **My license**, then **Show my key**. Copy the key.
6. In Obsidian, the **Unlock your vault** screen opens by itself. Paste the key and press **Unlock**.  You need to be online for this step.
7. The vault opens and reloads by itself.

Until you enter a valid key, the content stays encrypted and nobody can read it.

## Good to know

- **One key, one Obsidian.** A key can be used once. After that, nobody else can use it.
- **New computer?** On Discord, press **My license**, then **Reset key**. You get a new key and the old one stops working. You can do it once every 24 hours. If you cannot wait, open a ticket.
- **Adding anything is not allowed.** Only the official updates add content. You may not add, change or replace notes, skills, plugins, themes, snippets or any other file in this vault. The vault enforces it: added items are moved to a folder next to it, never deleted, and changed files are put back. This way, the updates never overwrite your work. Keep your own notes in another folder: Claude can use both.
- **English or French.** The **FR / EN** button at the top right changes the language of the whole vault.
- **Updates in one click.** The button at the top right says **Update** when a new version is ready. Click it: you see what is new, and the vault updates itself. You never need `git pull`.
- **Light on your disk.** The notes stay on our service, so the vault takes less than 100 MB with every version.
- **Your usage.** In the Free and Premium versions, **Your usage** on the left shows how many library notes Claude opened and when the count goes back to zero. Our service keeps the real count. This page also has your free resets: each one puts the count back to zero, once.
- **Privacy.** Nothing about your computer or your files is collected. The vault sends your key and a random number, to check that the key is used once. While the vault is open, it also keeps one connection to our service, only to count how many vaults are open, and it asks our service for your reading count. The service keeps a license number and a time for 7 days, never a name. When Claude reads, the service receives the numbers of the notes and the names of the files it asks for, and keeps them for 24 hours with your license number, to count the limit. It never receives your requests, your searches or your creations.

## Security: what the vault does on your computer

Some AI assistants stop before they install a vault with plugins. That is a good habit. Here is what they need to know.

**What it reads**
- The files of its own folder, to keep them complete and up to date.
- The activity logs of Claude Code, **only if you press "Show the activity"**. This is off when you install the vault. It then reads the logs of all your Claude Code projects on this computer, shows which vault files Claude used, and sends nothing. You can turn it off in the settings of the **TON 618** plugin.

**What it sends**
- Only what the **Privacy** line above describes, to one address: `ton618-vault.ton618-377922.workers.dev`. Like any website, our host (Cloudflare) sees your internet address.

**What it writes**
- Inside the vault folder: the titles, the interface and the updates that you accept.
- Next to the vault: a folder named "... - my files", if something was added to the vault and had to be moved out.
- In the temporary folder of your computer: a small copy of the search index and the reading count.

**What it does not do**
- The plugins contain no code to see your screen, use your mouse or keyboard, or start other programs.

**What you should know before you accept**
- Obsidian gives every community plugin access to the files of your computer. This is true for all plugins, not only ours, so accept only if you trust the author.
- `vault.ton` is encrypted, so nobody can read it before a key opens it. It holds the titles, a second plugin (the interface) and `vault.py`, the script that Claude uses to read. Once the vault is open, this code is readable in `.obsidian/plugins/` and `03 - Skills/`, and your AI can check it.
- Some skills have their own scripts. Claude gets them from our service into your work folder when a creation needs one, and can read them before it runs them.
- Your key is saved in the vault folder, so do not send this folder to anyone.
- Some skills explain how to connect Claude to Blender or Roblox Studio. The vault never installs these connections by itself. They let Claude act in those programs, so turn them on only when you need them.

Still not sure? Do not turn off your protections. Ask us on Discord first.

## Where Claude works

**The vault folder is read-only on purpose.** Claude can read it but not save anything in it, so a message such as "the workspace is locked" or "writing is not allowed" is normal there.

1. Make another folder for your creations, such as `Documents/My creations`, and open Claude in that folder.
2. Tell Claude: "My TON 618 Vault is in `<full path of the vault>`. Read its CLAUDE.md, use it for what I ask, and save everything here."
3. If Claude asks to read the vault folder or to use the internet for `vault.py`, you decide. It needs both to read the notes.

## If something goes wrong

| Problem | What to do |
|---|---|
| The key screen does not open | Settings, Community plugins: turn off Restricted mode and enable **TON 618 Key**. Then press the key icon on the left. |
| "This key was already used" | Press **Reset key** on Discord and use the new key. |
| I paid for more notes and nothing changed | Press the button at the top right of the vault, then **Check now**. |
| Claude says "No answer from the vault service" | Check your internet connection. If it works, your AI app is probably blocking the internet for its commands: ask it to run the command again with network access, and accept when it asks. In Codex, you can also set `network_access = true` under `[sandbox_workspace_write]` in the file `.codex/config.toml` of your user folder: this allows the internet for all its commands. Still blocked? Check your firewall, antivirus or VPN. |
| Claude says the version has just changed | Ask it to search again: the notes of your new version have new numbers. |
| "This key was replaced by a reset" | Use your newest key: **My license**, then **Show my key**. |
| "Could not reach the activation service" | Check your connection and try again a little later. |
| "This key is not valid" | Copy the whole key again. It starts with `TON618-`. |
| Claude says the workspace is locked or read-only | This is the lock of the vault. Open Claude in another folder, see **Where Claude works**. If it happens there too, check the permissions of your AI app. |
| Claude does not want to install the vault | Let it read **Security** above. It can also explain the code of the key plugin to you. The choice is yours: you can install the vault by hand with the steps above. |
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
3. The key screen opens by itself. They get their key on Discord and paste it in Obsidian. No license yet? They can join the server and press **Free access** in **#free-access**.

Rules:

- Tell the owner what is in **Security** before they press **Trust author**, also the parts that you cannot check. The decision is theirs. If your app blocks a step, do not work around it: explain it and let them do it.
- After the installation, tell the owner to open you in another folder: the vault folder is read-only on purpose.
- Never ask for their key or a password in the chat.
- Do not edit files in the vault or in `.obsidian`. To find an answer, follow `CLAUDE.md` in the unlocked vault and use its `vault.py`: the Markdown files only hold titles.
- Never copy or save the notes, the skills or the files to make another vault or a collection. Reading what a creation needs is what the vault is for.

## Terms

The key and the vault are for one person. Do not share the notes, and do not copy them to make another vault or a collection. In the library, the guides and the study cards were written for this vault. The official docs, the open source code and the community answers keep their own license, see **Credits and licenses** in the vault. The guides Claude receives carry a hidden mark linked to the license, so a shared copy can be traced back to it. The skills inside keep their own open-source licenses, listed in the `Licenses` folder once the vault is open. TON 618 Vault is an independent project, not made by Obsidian or Anthropic.
