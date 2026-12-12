# 📘 CobbleWorkers Guide

## 🤖 Overview

{% hint style="info" %}
<p align="center">
CobbleWorkers allows you to assign specific tasks to your Pokémon in order to automate various activities around your base. Each role has unique abilities and can contribute to resource production or gathering.
</p>
{% endhint %}

<p align="center">
This guide covers the worker roles in Cobblemon Realms, which Pokémon can fill them, and the settings that control their work radius.
</p>

---

## ⚙️ How It Works

**First job: fill a cauldron.** Place an empty cauldron near a **Pasture Block**, then let a Water-type Pokémon roam from that pasture. With the bundled water-generator job, an eligible Pokémon takes the task automatically and fills the cauldron. There is no separate job to assign in a menu.

Full and Lite 6.3 ship a scan radius of **8 blocks horizontally** and **5 vertically** in `cobbleworkers.json` in the `config/cobbleworkers/` folder. If the Pokémon stays idle, check that the cauldron is empty, close enough and reachable, and that the Pokémon is roaming in the pasture. If it has just filled another cauldron, allow for the job’s **90-second cooldown per Pokémon**. Server owners can override the jobs and settings.

---

## 🧬 Custom Configuration

In CobbleWorkers 2.0.7, the active job definitions specify which Pokémon are eligible, for example by type, species, Ability or move. The shipped archives also contain an older `config/cobbleworkers.json` with example species lists. Use the job requirements below for the bundled 2.0.7 jobs. A server datapack can supply different job definitions.

---

## 🧑‍🌾 Worker Roles

### 🌱 Farming
- **Apricorns (Bug)**: Scyther, Heracross, Ribombee  
- **Berries (Grass)**: Chikorita, Turtwig, Grookey  
- **Crops (Grass)**: Bulbasaur, Rowlet, Leafeon  
- **Nether Wart (Ghost)**: Gastly, Duskull, Mimikyu  
- **Mints (Fairy)**: Sylveon, Ralts, Togepi  

### ⛏️ Resources
- **Amethyst (Rock)**: Geodude, Onix, Nosepass  
- **Tumblestone (Steel)**: Magnemite, Aron, Beldum  

### 🔥 Generators
- **Lava (Fire)**: Charmander, Slugma, Torkoal  
- **Water (Water)**: Wooper, Totodile, Mudkip  
- **Powder Snow (Ice)**: Snover, Snorunt, Vanillite  
- **Fuel (Fire)**: Torchic, Litwick, Numel  
- **Brewing (Dragon)**: Dratini, Axew, Gible  

### 📦 Gathering
- **Honey**: Combee or Vespiquen
- **Fishing**: a Water-type Pokémon in water
- **Pickup loot**: a Pokémon with the **Pickup** Ability
- **Dive loot**: a Pokémon in water that knows **Dive**
- **Ground item gathering**: a Psychic-type Pokémon

### 🛠️ Support
- **Healing**: a Pokémon with a supported move such as **Wish**, **Recover** or **Life Dew** can heal nearby players.
- **Fire Extinguishing (Water)**: Squirtle, Piplup, Oshawott  

---

## ☝🏼 Tips

{% hint style="success" %}
### ✅ Practical Tips:

- For server owners, adjust the scan in `cobbleworkers.json` in the `config/cobbleworkers/` folder and use datapack job definitions for eligibility rules.
- Match the Pokémon to the requirements of the task you want.
- Specialize roles for better efficiency
- Place healers near frequently visited areas
</p>
{% endhint %}

---

{% hint style="success" %}
## 📥 Contact Us

<p align="center">
If you have any questions, suggestions, or changes to propose, feel free to join us on <a href="https://discord.gg/kb8NSTF45n">Discord</a> and contact <strong>@FabLeKebab</strong> directly on the server for anything related to the wiki, or <strong>@Levels</strong> for anything related to the modpack.
</p>
{% endhint %}
