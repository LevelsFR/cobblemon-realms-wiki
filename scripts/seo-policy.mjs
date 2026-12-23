export const nonIndexableMarkdown = new Set([
  'mods-guides/legendary_monuments/distortion_world.md',
  'mods-guides/legendary_monuments/distortion_world_portal.md',
  'fr-FR/mods-guides/legendary_monuments/distortion_world.md',
  'fr-FR/mods-guides/legendary_monuments/distortion_world_portal.md'
]);

export function isNonIndexableMarkdown(sourcePath) {
  return nonIndexableMarkdown.has(sourcePath);
}

const localizedTitles = {
  'pokemons-exclusives/ash-greninja.md': ['Ash Greninja: Forms, Ability and Crafting', 'Amphinobi de Sacha : formes et talent'],
  'pokemons-exclusives/illusionary_rayquaza.md': ['Illusionary Rayquaza: Ability and Crafting', 'Rayquaza Illusion : talent et fabrication'],
  'mods-guides/rustling_spots.md': ['Rustling Spots: Encounters and Rewards in Cobblemon', 'Rustling Spots : rencontres et récompenses dans Cobblemon'],
  'mods-guides/CobbleSafari/safari_dimension.md': ['Safari Dimension: Access and Rules in Cobblemon', 'Dimension Safari : accès et règles dans Cobblemon'],
  'pokemons-exclusives/crystal-onix.md': ['Crystal Onix and Crystal Steelix: Evolution and Locations', 'Onix et Steelix de cristal : évolution et localisation'],
  'pokemons-exclusives/primal_dialga.md': ['Primal Dialga: Form, Ability and Crafting', 'Dialga Primal : forme, talent et fabrication'],
  'installation.md': ['Install Cobblemon Realms: Client and Server Guide', 'Installer Cobblemon Realms : jeu et serveur'],
  'pokemons-exclusives/mt_mt2.md': ['MT and MT2: Stats and Spawn Locations', 'MT et MT2 : statistiques et lieux d’apparition'],
  'pokemons-exclusives/virus-groudon.md': ['Meta Groudon: Ability and Crafting', 'Meta Groudon (Groudon Virus) : talent et fabrication']
};

export function seoMetadataOverride(sourcePath, heading, language) {
  if (!sourcePath) return null;

  const isFrench = language === 'fr';
  const relative = sourcePath.replace(/^fr-FR\//, '');
  const localizedTitle = localizedTitles[relative];
  if (localizedTitle) return { title: localizedTitle[isFrench ? 1 : 0] };
  const cleanHeading = String(heading || '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
  if (relative === 'pokemons-exclusives/baby-legends.md') {
    return isFrench
      ? {
          title: 'Baby Legends Cobblemon, apparitions et évolutions',
          description: 'Retrouvez les Baby Legends de Cobblemon Realms, leurs biomes d’apparition et les conditions pour les faire évoluer en Pokémon légendaires.'
        }
      : {
          title: 'Baby Legends in Cobblemon, spawns and evolutions',
          description: 'Find Baby Legends in Cobblemon Realms by biome and learn how each custom baby Pokémon evolves into its legendary form.'
        };
  }

  if (relative === 'pokemons-exclusives/extra-eevee.md') {
    return isFrench
      ? {
          title: 'Extra Eeveelutions, les évolutions d’Évoli dans Cobblemon',
          description: 'Découvrez les évolutions supplémentaires d’Évoli dans Cobblemon Realms, avec leurs biomes, talents et méthodes d’évolution.'
        }
      : {
          title: 'Extra Eeveelutions in Cobblemon, evolution guide',
          description: 'Explore the extra Eevee evolutions in Cobblemon Realms, including their spawn locations, abilities and evolution methods.'
        };
  }

  const generation = relative.match(/^pokemons-guides\/gen-list(2?)\/gen_(\d+)\.md$/);
  if (generation) {
    const type = generation[1] === '2' ? 'obtain' : 'spawn';
    const title = isFrench
      ? `${type === 'spawn' ? 'Lieux d’apparition des' : 'Comment obtenir les'} Pokémon légendaires : ${cleanHeading}`
      : `${type === 'spawn' ? 'Legendary Pokémon Spawns' : 'How to Obtain Legendary Pokémon'}: ${cleanHeading}`;
    const description = isFrench
      ? (type === 'spawn'
        ? `Découvrez les lieux et biomes d’apparition des Pokémon légendaires de ${cleanHeading} dans Cobblemon Realms.`
        : `Découvrez comment obtenir ou invoquer les Pokémon légendaires de ${cleanHeading} dans Cobblemon Realms, avec les objets et étapes requis.`)
      : (type === 'spawn'
        ? `Find the spawn locations and biomes for ${cleanHeading} Legendary Pokémon in Cobblemon Realms.`
        : `Learn how to obtain or summon ${cleanHeading} Legendary Pokémon in Cobblemon Realms, including the required items and steps.`);
    return { title, description };
  }

  if (relative === 'pokemons-guides/legendary_monuments.md') {
    return isFrench
      ? {
          title: 'Guide d’invocation des Pokémon légendaires',
          description: 'Parcourez les guides d’invocation des Pokémon légendaires de Cobblemon Realms, classés par génération.'
        }
      : {
          title: 'Legendary Pokémon Summoning Guide',
          description: 'Browse Cobblemon Realms guides for summoning and obtaining legendary Pokémon, organized by generation.'
        };
  }

  if (relative === 'pokemons-guides/myths-and-legends-legendaries.md') {
    return isFrench
      ? {
          title: 'Lieux d’apparition des Pokémon légendaires',
          description: 'Trouvez les biomes et lieux d’apparition des Pokémon légendaires dans les guides Cobblemon Realms classés par génération.'
        }
      : {
          title: 'Legendary Pokémon Locations and Biomes',
          description: 'Find legendary Pokémon spawn locations and biomes in the Cobblemon Realms guides, organized by generation.'
        };
  }

  const ultraDimension = relative.match(/^mods-guides\/CobbleSafari\/ultra-dimensions\/(ultra_[a-z]+)\.md$/);
  if (ultraDimension) {
    const name = ultraDimension[1].replace(/^ultra_/, '').replace(/(^|_)([a-z])/g, (_, space, letter) => `${space ? ' ' : ''}${letter.toUpperCase()}`);
    return isFrench
      ? {
          title: `Ultra ${name} : rencontres de Pokémon`,
          description: `Consultez les rencontres de l’Ultra-Dimension Ultra ${name} dans Cobblemon Realms; elles varient selon le rang de la brèche et les réglages du serveur.`
        }
      : {
          title: `Ultra ${name}: Pokémon Encounters`,
          description: `Explore the Ultra ${name} encounter pool in Cobblemon Realms; Pokémon can vary with wormhole rank and server settings.`
        };
  }

  const starterTwo = relative.match(/^pokemons-exclusives\/(char2|bulb2|squi2)\.md$/);
  if (starterTwo) {
    const name = isFrench
      ? cleanHeading
      : { char2: 'Charmander Two', bulb2: 'Bulbasaur Two', squi2: 'Squirtle Two' }[starterTwo[1]];
    return isFrench
      ? {
          description: `Découvrez ${name}, ses statistiques, ses talents et sa méthode d’obtention par résurrection de fossiles dans Cobblemon Realms.`
        }
      : {
          description: `Explore ${name}'s stats, abilities, and fossil restoration method in Cobblemon Realms.`
        };
  }

  if (relative === 'mods-guides/CobbleSafari/cobblesafari.md') {
    return isFrench
      ? {
          title: 'Guide CobbleSafari : Safari et Ultra-Espace',
          description: 'Découvrez comment accéder à la Dimension Safari, quels Pokémon y trouver et où consulter les guides de l’Ultra-Espace dans Cobblemon Realms.'
        }
      : {
          title: 'CobbleSafari Guide: Safari and Ultra Space',
          description: 'Find how to reach the Safari Dimension, which Pokémon appear there, and where to find the Ultra Space guides for Cobblemon Realms.'
        };
  }

  if (relative === 'mods-guides/legendary_monuments/dream_string.md') {
    return isFrench
      ? {
          title: 'Comment obtenir le Fil du Rêve',
          description: 'Obtenez le Fil du Rêve en combattant des Pokémon la nuit dans Cobblemon Realms, puis utilisez-le pour fabriquer un Attrape-Rêves.'
        }
      : {
          title: 'How to Get Dream String',
          description: 'Learn how to get Dream String from nighttime Pokémon battles and use it to craft a Dream Catcher in Cobblemon Realms.'
        };
  }

  if (relative === 'pokemons-guides/cobbleworkers-guide.md') {
    return isFrench
      ? {
          title: 'Guide CobbleWorkers : métiers des Pokémon',
          description: 'Consultez les métiers de CobbleWorkers dans Cobblemon Realms, les Pokémon qui peuvent les exercer et les réglages de leur zone de travail.'
        }
      : {
          title: 'CobbleWorkers Guide: Pokémon Jobs',
          description: 'Find which Pokémon can do each CobbleWorkers job in Cobblemon Realms and how the work radius and cooldowns are configured.'
        };
  }

  if (relative === 'pokemons-exclusives/black_tyranitar.md') {
    return isFrench
      ? {
          title: 'Où trouver Tyranocif Noir',
          description: 'Trouvez Tyranocif Noir dans Cobblemon Realms. Le guide indique les villages concernés, ses niveaux d’apparition et ses talents.'
        }
      : {
          title: 'Where to Find Black Tyranitar',
          description: 'Find Black Tyranitar in Cobblemon Realms, with the village spawn locations, encounter levels, and abilities of this rare form.'
        };
  }

  if (relative === 'pokemons-guides/levelcap-and-trainers.md') {
    return isFrench
      ? {
          title: 'Niveau maximum et progression des arènes',
          description: 'Comprenez le niveau maximum de votre équipe, l’ordre des arènes et la progression des badges dans Cobblemon Realms.'
        }
      : {
          title: 'Cobblemon Level Cap and Gym Progression',
          description: 'Learn the Cobblemon Realms level cap, Gym World Tour order, badge progression, and how the team level limit increases.'
        };
  }

  if (relative === 'cobblemon-craft/aprijuice-guide.md' && isFrench) {
    return { title: 'Guide de l’Aprijuice' };
  }

  return null;
}
