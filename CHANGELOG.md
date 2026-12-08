# What's new in CityHQ

Each version's section is shown in the app before it updates, and on its GitHub release page.

## Unreleased

- **A tidier download.** The app no longer includes CityHQ's own tests, which it never uses. The build now stops if one ever gets in.

## 1.9.6

- **No more blank windows.** CityHQ's window now always says what's going on:
  - **A screen breaks:** you see **CityHQ hit a problem**, with **Reload CityHQ** and **Report a problem**. Report a problem comes filled in with what happened, and the error goes in CityHQ's log, so the report's technical details include it.
  - **The page can't load, or the window stops:** you see the same message with **Reload CityHQ**.
  - **While CityHQ starts:** it says **Starting CityHQ…**, and if that takes too long, what to do.

  Your server keeps running through all of this.
- **Every release is opened on every screen before it's published,** with no server chosen and on a server, in Simple and in Pro. A screen that comes up broken now stops the release instead of reaching you.

## 1.9.5

- **The Welcome screen shows again.** Since 1.8.0, CityHQ's window stayed blank whenever no server was chosen: after **Change server** in Settings, and on the first start of a new download. The Welcome screen now opens, and picking a server from it brings CityHQ back on that server.

## 1.9.4

- **Change any file on the Files page, not just text.** This works on every file and folder in the server folder: pictures, sounds, videos, fonts, game files and scripts.
  - **Replace…** on an open file puts a new one in its place under the same name, so whatever uses that name picks it up: a loading screen's background or music, a car's textures, a script's images. If the new file is a different kind, CityHQ asks first.
  - **Add files** and **New folder** sit on every folder, and you can drag files from File Explorer onto the list. If a file with that name is already there, CityHQ asks before replacing it.
  - **Rename** and **Delete** are under the ⋯ button, on files and on the open folder. Deleting a script's own folder removes the script the same way the Resources page does.
  - **Undo:** whatever is replaced or deleted is kept for 30 days. Undo it right away from the bar that appears, or later from What changed on the Backups page.
  - **Restart:** when the change is to a running script, the same bar offers to restart it so players get the new file. It also says when that applies: a loading screen at players' next join, and streamed game files after players reconnect.
  - **Protected:** files ending in .cfg can still be changed in the editor, where their passwords and keys stay hidden, but they can't be replaced, renamed or deleted. CityHQ's own helper can't be changed at all. Folders with running scripts in them can't be renamed or deleted until those scripts are stopped.
  - **Hosted servers:** for now, add and replace files with your host's file manager.
- **Sounds and videos play on the Files page,** and you can skip to any point in them.
- **Undo for hosted servers' files.** Undo in What changed now works for a file saved on a hosted server. Before, it said the file no longer existed.

## 1.9.3

- **Right answers on PCs in other languages and regions.** These now work whatever language Windows is in, and however the PC writes dates:
  - the restart explanations, which read the date txAdmin writes in the PC's own format (11/14/2026 in the US, 14.11.2026 in Germany, 2026/11/14 in Japan, and others)
  - Health's sleep check, which on Windows in another language said "The PC never sleeps on its own"
  - the firewall check in "Let friends join"
  - spotting Smart App Control blocking the server when it starts
- **A port taken by another program is named.** When something else uses the port of the server's txAdmin or CityHQ's own database, Start says which program it is, instead of waiting five minutes and calling it a stuck start. If CityHQ itself can't start because its port is taken, it says by what (or that Windows is keeping it, which a restart usually fixes).
- **Two servers started from the same FiveM folder** are told apart by their txAdmin's port, so Stop and Restart only ever reach this one.
- **Phone access:**
  - **Signed-in phones:** Settings lists the phones signed in, with the device and when each was last used. You can sign out one phone, or all of them, while this PC stays signed in.
  - **7-day sign-ins:** phones now sign in for 7 days instead of 30.
  - **Public networks:** when Windows calls the network Public, as it does café and hotel Wi-Fi (and often home Wi-Fi it hasn't been told about), CityHQ warns you, since phone access isn't encrypted. A button opens the Windows settings where you can set your home Wi-Fi to Private.
- **New documents.** These are on GitHub and in the source download:
  - PRIVACY.md: everything CityHQ keeps, everything it sends and where, and how to remove it all
  - SECURITY.md: how to report a security problem privately
  - CONTRIBUTING.md: how to work on CityHQ

  The app now includes the licences of the software its screens are built with.

## 1.9.2

- **Crash alerts keep working during backups.** The nightly backup now runs alongside everything else. Before, while it ran (up to an hour on a big server), CityHQ didn't notice crashes, warn players or make scheduled restarts.
- **Restarts the PC slept through are skipped.** If the PC was asleep when a planned restart was due, CityHQ no longer restarts the moment it wakes, hours late and without warning players. It notes the skipped restart, and the next scheduled one happens at its usual time.
- **The console can't crash the server through CityHQ's helper.** Commands that would make the helper (qb-control) stop or restart itself are refused with a plain explanation, including `exec server.cfg` and `ensure [local]`, which got through before. A resource restarting itself crashes the whole server. CityHQ's helper updates to 1.7.1 at the next server restart.
- **Changes to server.cfg can't undo each other.** Two changes at the same moment (from the PC and a phone, say, or a fix during an install) now take turns, so neither is lost and server.cfg can't be left cut short. The same goes for saving a file in the editor.
- **Safer saving.** Every file CityHQ saves is written all the way to the disk before it replaces the old one, so a power cut can't leave an empty file behind.
- **Damaged settings are recovered.** If CityHQ's own settings file is damaged, CityHQ uses the copy it keeps from its last start, keeps the damaged file aside and tells you, instead of quietly starting over with a new passcode.
- **Phone access follows the network.** When the PC joins Wi-Fi after CityHQ opened (at sign-in, say) or gets a new address, phone access starts on it within a minute. Before, it stayed off until CityHQ was restarted.
- **Move to a host:** finishing only copies your database once the server on this PC has really stopped. If it couldn't be stopped, or CityHQ couldn't check whether anyone was playing, nothing is copied and it says what to do.

## 1.9.1

- **txAdmin for hosted servers.** Settings has a txAdmin card with an **Open txAdmin** button. CityHQ reads txAdmin's port from your host's settings for the server, and checks that the port is open and the page answers.
- When txAdmin's port isn't one your host opened for the server (so its page can't be reached), the card and Health say so, with the steps: add a port under Network in your host's panel, point txAdmin at it under Startup, and restart.
- Health also says when txAdmin is switched off in your host's settings, or when its page doesn't answer.

## 1.9.0

- **Crash alerts.** When the server crashes or goes down, CityHQ tells you what happened and why, in plain words: a Windows notification, and the crash in **Things to fix** on Home with its fix.
  - When switching something off fixes it, such as a script the server got stuck on while starting, there's a button for it. Otherwise you get the steps.
  - It recognises a license key that's inactive or refused, running out of memory, a script stuck while starting, the server freezing, a crash while a script loads, and a script error just before a crash.
- **On Discord too.** Paste a channel's webhook link in Settings, under Crash alerts, and every crash is posted there, so you hear about it on your phone. A crash loop is summed up instead of posted over and over, and you get a message when the server is back up. The link is locked on your PC like a host's key, and only CityHQ's summary is sent, never log lines.
- **Hosted servers are watched now.** CityHQ follows the console for txAdmin restarting a crashed or frozen server, and for your host reporting the whole server crashed (and whether memory ran out). If your host stops restarting it, CityHQ tries once more when "Bring the server back if it goes down" is on.
- On a PC, crash alerts now say why, using txAdmin's reason and the server log, instead of only "the game server crashed".
- "Your key is inactive", the error FiveM gives a license key without its details on the Cfx.re Portal, is now recognised, with the steps to fix it.

## 1.8.6

- **Shown as private?** FiveM shows a server as private when it isn't on its server list. CityHQ now finds the two server.cfg causes on hosted servers and fixes each with one button in **Things to fix**:
  - **sv_master1 "":** this line tells the server not to report to FiveM's list. **Switch that line off** keeps it in server.cfg, switched off.
  - **The list checks the wrong address:** some hosts' servers go out to the internet from a different address than players use, and FiveM's list then can't confirm the server. **Give FiveM's list your host's address** adds `sv_listingIpOverride` with the address your host's panel gives.
- Both save a copy of server.cfg first and can be undone, and take effect when the server restarts.
- "Your server isn't on FiveM's server list" now quotes what FiveM's list said in the console. If the list couldn't reach your server even at its own address, it says to ask your host.
- Health no longer says friends can reach a server on this PC when sv_master1 "" keeps it off the list, and offers the same fix. A hosted server's Health says when it isn't on the list.

## 1.8.5

- **Move to a host:** your server keeps its license key. Since October 2026, a server's name and its place in FiveM's server list belong to its key, set on the Cfx.re Portal. A move that switched to your host's key left the server under FiveM's default name and off the list. Your host's key is now used only if server.cfg on your PC has none.
- If you moved your server with an earlier version and it isn't on FiveM's list, **Things to fix** on Home offers **Use your PC server's license key**. CityHQ copies the key from your PC itself, so you never handle it. A copy of server.cfg is saved first, and you can undo it.
- **Hosted servers:** CityHQ asks FiveM's server list every few minutes whether it has your server. While it doesn't, Home shows your host's direct address, which always works, instead of the cfx.re link, which only opens for a listed server.
- When your server has been up for 10 minutes and still isn't listed, **Things to fix** explains why and how to fill in its details on the Cfx.re Portal.

## 1.8.4

- **Move to a host:** the move now brings all of server.cfg. Before, it left out CityHQ's own section of it, which holds scripts you installed or switched on in CityHQ, admins added on the Admins page, and settings CityHQ added, such as player slots.
- If you moved your server with an earlier version, **Things to fix** on Home lists what was left out, read from your server on your PC, with a **Put them back** button. A copy of server.cfg is saved first, and you can undo it. Restart the server afterwards. Anything your host's server.cfg already sets its own way is left as it is.
- An invisible mark that some editors put at the start of a file (a byte-order mark) no longer ends up partway down the moved server.cfg, where it could stop a line from working.

## 1.8.3

- **Move to a host:** finishing no longer stops with "The host didn't accept that SFTP username or password" while copying txAdmin's player records (bans, warnings, playtime). If SFTP doesn't work, for example because the panel password changed after the move started, CityHQ sends the file through your host's panel instead.
- If txAdmin's records can't be copied at all, the move still finishes and says how to copy that one file yourself. If a move stopped there, press Finish the move again.

## 1.8.2

- **Move to a host:** copying the database no longer stops with "ERROR 1227 ... you need the SET USER privilege". Triggers, views, procedures and events in a database name the account that made them, and a rented database won't accept another account's name. CityHQ now leaves those names out while copying, so they belong to your host's database account and work the same. Your data isn't changed. If a move stopped there, press Finish the move again.
- The same fix applies when restoring CityHQ's own backups with a database account that has limited rights, such as some XAMPP and MySQL setups.

## 1.8.1

- On Home, **See all** under Things to fix opens the whole list, with its fixes, right there. Before, it sent you to the Health page, which has its own checks rather than this list, and on a phone it miscounted how many more there were.
- The red count of things to fix now sits on Home in the menu, where they're listed, instead of on Health.

## 1.8.0

- **A new look.** CityHQ is now a proper desktop app: its own title bar with your server's name and Windows' own window buttons, a menu down the side, a status bar along the bottom, and calm dark panels instead of glowing cards.
- **A new Home page.** Type what you want to do in your own words, like "kick a player", "make it rain" or "give Lena a bandage". Suggestions show as you type. Things that need details open a short form, and risky ones (kick, ban, stop, restart) always ask first.
- Everything you do on Home shows up there as a block, with the result. The live log is right underneath, and a panel beside it shows who's on, how hard the server is working, anything to fix and what's coming up.
- **Simple and Pro.** Simple, the default, adds a welcome, clickable starting points, and plain-word summaries of the log. Pro shows the command for everything, the raw log, the console, and runs anything else you type as a server command, like txAdmin. Switch at the top right.
- **Ctrl K** brings up the same box on any page to find a player, a script or a page, or to start an action.
- The old dashboard is now **Stats**: players, CPU and memory over time, and the calendar.
- The banner preview on the City page now looks like the in-game announcement.
- Settings' "New to running a server?" card no longer leaves a big empty space.

## 1.7.2

- Move to a host can sign in to hosted database servers that only take encrypted connections. CityHQ tries an ordinary connection first and an encrypted one after, and your server on the host is set up the same way.
- When CityHQ can't sign in to your host's database, it shows the database's own error message, so you can tell a wrong password from a blocked connection.
- If your host's panel doesn't give CityHQ a database's password, or the one it gives doesn't work, CityHQ asks you to type it (the eye button in your panel's Databases tab shows it).

## 1.7.1

- Move to a host works with panels that don't share their database's address, such as RocketNode's. CityHQ looks for it in more places, and if the panel doesn't give it, asks you to type the Endpoint from your panel's Databases tab.
- The new database for your server is made when the move starts, and CityHQ checks it can sign in to it then. Before, that was only found out at the very end, after your server on this PC had stopped.
- If a move was started before, CityHQ uses the database it already made instead of making another.

## 1.7.0

- New look for CityHQ's messages in game. Announcements appear at the top of the screen with a purple tag, a large title and a timer line that shrinks until they close. They replace GTA's old big-message banner.
- Small messages, such as "Your car was repaired" or a message from staff, appear on the right in the same style, with a tag that says who they're from. They stack when several arrive at once.
- Restart warnings, Clear the streets and messages to one player use the new look too.
- CityHQ's helper on the server updates to 1.7.0 at its next restart.

## 1.6.0

- Hosted servers get **Health**: CityHQ's helper, the database, the start order, scripts server.cfg starts that aren't there, and your plan's disk and memory. The PC-only checks (sleep, firewall, router) aren't shown.
- Hosted servers get **Problems**: the same plain-English explanations as a server on your PC, from your host's live console, with one-click fixes for server.cfg.
- Hosted servers get **Backups**:
  - With a panel API key, your host's own backups. Make them, download them, and restore them after a confirm.
  - With any host, CityHQ's copy of the database and server.cfg, kept on your PC.
- Hosted servers can **install scripts** from a zip, a folder or GitHub. CityHQ unpacks and reads them on your PC, then sends them to your host. **Remove** moves them aside on your host, and Undo puts them back.
- The Resources page shows what each script needs on hosted servers too.
- CityHQ's helper on the server updates to 1.6.0 at its next restart.

## 1.5.0

- Move to a host: under Settings, CityHQ moves the server on this PC to one you rent (RocketNode and other hosts). It takes every resource, maps and cars included, plus the database and server.cfg.
- Before anything changes, it checks the space on your host, the database, and whether your resources are already uploaded.
- The upload picks up where it stopped if the internet drops or CityHQ closes, and the PC is kept awake while it runs.
- With a panel API key, your host unpacks the resources itself, which is much faster. With SFTP only, files go up one by one.
- You finish the move yourself, when nobody is on. CityHQ stops the server here, copies the database and settings, starts it on your host and switches over.
- Your server on this PC is never deleted. The host's old resources and server.cfg are kept as copies too.

## 1.4.1

- Hosted servers: the join address is your server's Cfx.re join link (or your host's address), not "localhost".
- Hosted servers connected over SFTP show their own name instead of the SFTP address.
- Hosted servers no longer show a nightly backup under Coming up, since CityHQ doesn't back them up yet.
- When a hosted server's helper isn't answering yet, CityHQ says to restart the server from your host's panel.

## 1.4.0

- CityHQ can now run a server you rent from a host, such as RocketNode. On the Welcome screen (or Settings, Change server) choose "It's hosted", then connect with your panel's API key or with SFTP.
- With a panel API key (RocketNode and other Pterodactyl-style panels): start, stop and restart, the live console, CPU and memory, and editing files.
- With SFTP, which works with almost any host: editing files and the console from txAdmin's log. Start and stop the server from your host's panel.
- Players, City, Admins, the whitelist and turning resources on and off work through CityHQ's helper, which is added when you connect and starts at the server's next restart.
- Your API key or password stays on your PC, locked with Windows' own protection, and is taken out of problem reports.
- Not for hosted servers yet: Health, Backups, finding problems and installing scripts.

## 1.3.0

- CityHQ now works with Qbox servers as well as QBCore. It recognises a Qbox server when you connect it, and "Make me a new server" lets you choose QBCore or Qbox.
- On Qbox, the player tools use Qbox's own scripts: money, jobs, gangs, ox_inventory items, revive (qbx_medical), jail (xt-prison), weather (Renewed-Weathersync), cars with keys, and Qbox's admin groups.
- The install check and problem tips know Qbox: Qbox scripts count as a fit, QBCore scripts run through Qbox's QBCore bridge, and links go to Qbox's documentation.
- Servers that use ox_inventory with QBCore can now give and remove items from CityHQ.
- Buttons for things a server can't do, such as jail without a jail script, are hidden instead of failing.
- CityHQ's helper inside the server updates at its next restart.

## 1.2.1

- Report a problem, under Settings and on the Welcome screen: describe what went wrong, check the report, then open it on GitHub or copy it. CityHQ's version, the kind of setup and the last lines of its log can go with it, with license keys, passwords, player IDs, IP addresses and your Windows user name taken out. Nothing is sent until you choose to.

## 1.2.0

- CityHQ now updates itself. It checks for a new version every few hours, shows what changed, and installs it when you press Update now. Your game server keeps running while it does.
- Every download is checked against its published checksum before it's installed. If the new version doesn't open, the old one is put back.
- You can turn off automatic checks under Settings, Updates.

## 1.1.3

- "What changed" no longer shows "Invalid Date" for a fix that was undone.

## 1.1.2

- A new copy always opens on the Welcome screen.
- The GitHub page has a one-click download link.

## 1.1.1

- The Welcome screen reads a server's main folder correctly.

## 1.1.0

- CityHQ works with other people's servers: a Welcome screen finds an existing server (txAdmin, ports and a database such as XAMPP) or builds a new one.
- Ready-made download on GitHub Releases.
