# Sanctum Netrunning Core

Netarch mapper, scanner access points, and sheet jack-in for Cyberpunk RED on Foundry VTT.

Core rules only. No Elysia bonus. Scanner range is the roll total, not double.

## Install

1. Download the release zip.
2. In Foundry, go to **Add-on Modules** and choose **Install Module**.
3. Paste the manifest URL, or drop the unzipped folder into `Data/modules/sanctum-netrunning-core`.
4. Enable **Sanctum Netrunning Core**.
5. Reload.

Requires the **Cyberpunk RED - Core** system and Foundry 12.

Do not enable this and **Sanctum Netrunning** at the same time. They share architecture data and both hook the same sheets.

## Open the mapper

Make a script macro and paste this. Only a GM can open it.

```javascript
if (!game.user || !game.user.isGM) {
  ui.notifications.warn("Only the GM can open the mapper.");
} else if (game.netarch && typeof game.netarch.open === "function") {
  await game.netarch.open();
} else if (typeof game.netarchOpen === "function") {
  await game.netarchOpen();
} else {
  ui.notifications.warn("Mapper did not boot. Replace mapper.js and reload.");
}
```

## Players: open the GM's current architecture

The GM opens a map first. Players then run this script macro. If no map is open, it opens the architecture of an access-point token the player has targeted.

```javascript
if (game.netarch && typeof game.netarch.openCurrent === "function") {
  await game.netarch.openCurrent();
} else {
  ui.notifications.warn("Mapper did not boot. Reload and try again.");
}
```

## What it does

**Mapper**
- Build a blank map or generate one from the CPR tables.
- Set floors, budget, Black ICE, control nodes, passwalls, files, and demons. Blank fields still roll.
- Basic stays small. Standard is a light challenge. Uncommon is bigger. Advanced is the long one.
- Every netarch has a Root. Black ICE and demons do not spawn on Files, Control Nodes, Passwalls, or Root.
- Edit on expands the same bar on a blank or a generated map. Edit off collapses it.
- Drag a floor row to reorder it. Unlink floor drops that floor's connections. Unlink all clears every connection.
- Floor clips play on the tile. Unvisited floors stay gray until someone has been there or you reveal them.
- Players do not see floor names. Player preview shows their view.
- Players get Rules, Combat, and Runners. No All architectures button.
- Click a runner to select it. T targets, and T again clears it.
- Each jacked-in token moves on its own. A GM can move any token, select any floor, and drag ICE without jacking in.
- Two or more Ex-Disk add 1 NET Action on a physical jack in. A virtual jack in does not get that bonus. There is no Elysia bonus.
- Jack In asks Physical or Virtual, then Normal (1) or Stealth (2), and spends those NET Actions.
- A rezzed Armor program reduces incoming program damage by 4.
- Passwords block movement off that floor until the GM unlocks it. Unlock is on the Floors tab and on right-click.
- Short Distance Link and Long Distance Link floors move a runner to another architecture's entry. Both use the Control Node tile.
- New architectures are tagged with the current scene.

**Scanner**
- Right-click a token to set it as an access point, or assign and remove tokens on a Control Node.
- A Scanner roll reads the total and measures that distance with the scene ruler. It is not doubled.
- In range, the token image, name, and purple pulse show through walls.
- Only the user who rolled sees the pulse. Unassign stops it.

**Jack In**
- Jack In sits under Speed, with a line between them like Zap and Defense.
- It uses the selected access point, then the open mapper arch, then the nearest.
- Click it, pick Physical or Virtual, then Normal or Stealth, and the mapper opens already jacked into that architecture.

## Changelog

### 1.0.8
- When Pneuma's Combat Tools is installed and active, the Set access point and Assign to Control Node buttons are added to Pneuma's combat column on the Token HUD (as Pneuma-style buttons, through its pneumaCombatToolsRenderCTH hook) instead of being appended to the HUD's native right column, so they no longer push Pneuma's weapon buttons around. Without Pneuma the Token HUD is unchanged.

### 1.0.7
- Works on Foundry V12 with Cyberpunk RED Core 0.92.4 and Foundry V13 with Cyberpunk RED Core 0.93. Behavior on V12 is unchanged.
- On V13 the chat card hook uses renderChatMessageHTML, avatar uploads use V13's FilePicker class, and the Jack In button is also added to CPR 0.93 actor sheets that were already open when the module loaded.
- Dropped the old `async: true` option from two plain Foundry rolls (it does nothing on V12 and is deprecated).
- Mapper T on ICE and the red box are unchanged.

### 1.0.6
- Ports the Sanctum Netrunning 1.5.0, 1.5.1 and 1.5.2 fixes that are not custom-ICE or house-rule features.
- Mapper HP and floor ICE REZ follow the world Black ICE actor's REZ, so CPR damage applied from the damage card lowers the mapper bar even with no scene token. Re Rez restores that actor too. Damage taken by a placed ICE token is copied to its world actor.
- The CPR damage card also lists a player or enemy netrunner that the mapper marked, including added runners. The runner is found from the seat's stored actor, actor uuid or token uuid.
- Add Runner portraits use the NET avatar first, then the chosen token's art, then the actor image. Added runners get Upload NET avatar and Clear.
- A GM can click a floor, or an ICE portrait without dragging, to select it for Combat and Black ICE without turning on Edit map. Combat falls back to the floor the GM is on.
- A plain T on an enemy netrunner no longer adds extra Foundry targets. Shift+T still adds.
- Mapper T on ICE and the red box are unchanged. Damage is still applied by the GM through CPR's per-target button.

### 1.0.5
- Targeting again follows Sanctum Netrunning 1.4.9: pressing T marks the ICE in the mapper and uses Foundry targeting when a scene token is already there. The 1.0.3/1.0.4 toasts, GM populate-on-T, and scene visibility sync are removed.
- If there is no token on the player's current scene, T still records the world Black ICE actor and CPR's normal damage card lists that target, so the GM can apply damage with the per-target button. No GM client is required to place tokens. Ownership is unchanged.

### 1.0.4
- ICE tokens are created on the scene the player is viewing, even if the GM is looking at a different scene. Pressing T no longer depends on the GM sharing the player's scene.
- If the token is not on the player's scene yet, the mapper asks the GM client to place it there and retries targeting. Ownership is unchanged. The GM still applies damage through CPR.

### 1.0.3
- Pressing T in the mapper now sets a real Foundry target on the scene token for that Black ICE or runner, so CPR damage cards can list it and the GM can apply damage with the native per-target button.
- The red target box only appears when Foundry actually has that token targeted. If the token is missing, you get a warning instead of a fake highlight.
- ICE tokens on revealed or visited floors are visible on the scene so players can target them. Ownership is unchanged. The GM still applies damage through CPR.
