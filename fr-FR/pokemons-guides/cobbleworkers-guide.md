# 📘 Guide CobbleWorkers

## 🤖 Présentation

{% hint style="info" %}
<p align="center">
CobbleWorkers permet d'assigner certaines tâches à vos Pokémon afin d'automatiser différentes activités au sein de votre base. Chaque rôle dispose de capacités spécifiques et peut contribuer à la production ou à la collecte de ressources.
</p>
{% endhint %}

<p align="center">
Ce guide décrit les métiers disponibles dans Cobblemon Realms, les Pokémon qui peuvent les exercer et les réglages qui définissent leur zone de travail.
</p>

---

## ⚙️ Fonctionnement

**Première tâche : remplir un chaudron.** Placez un chaudron vide près d’un **bloc de pâturage**, puis laissez un Pokémon de type Eau se promener depuis ce pâturage. Avec la tâche de production d’eau fournie, un Pokémon éligible prend la tâche automatiquement et remplit le chaudron. Aucun métier n’est à attribuer dans un menu distinct.

Full et Lite 6.3 livrent un rayon de recherche de **8 blocs à l’horizontale** et de **5 à la verticale** dans `cobbleworkers.json` dans le dossier `config/cobbleworkers/`. Si le Pokémon reste inactif, vérifiez que le chaudron est vide, assez proche et accessible, et que le Pokémon se promène dans le pâturage. S’il vient de remplir un autre chaudron, tenez compte du **délai de 90 secondes par Pokémon**. L’administration d’un serveur peut remplacer les tâches et modifier les réglages.

---

## 🧬 Configuration personnalisée

Dans CobbleWorkers 2.0.7, les définitions de tâches déterminent quels Pokémon sont éligibles, selon leur type, leur espèce, leur talent ou leurs capacités. Les archives contiennent aussi un ancien fichier `config/cobbleworkers.json` avec des listes d’espèces. Les conditions ci-dessous sont celles des tâches fournies dans le JAR 2.0.7. Un datapack serveur peut fournir d’autres définitions.

---

## 🧑‍🌾 Rôles des Workers

### 🌱 Agriculture
- **Apricorns (Insecte)** : Insécateur, Scarhino, Rubombelle  
- **Baies (Plante)** : Germignon, Tortipouss, Ouistempo  
- **Cultures (Plante)** : Bulbizarre, Brindibou, Phyllali  
- **Netherwart (Spectre)** : Fantominus, Skelénox, Mimiqui  
- **Menthes (Fée)** : Nymphali, Tarsal, Togepi  

### ⛏️ Ressources
- **Améthyste (Roche)** : Racaillou, Onix, Tarinor  
- **Tumblestone (Acier)** : Magnéti, Galekid, Terhal  

### 🔥 Générateurs
- **Lave (Feu)** : Salamèche, Limagma, Chartor  
- **Eau (Eau)** : Axoloto, Kaiminus, Gobou  
- **Poudreuse (Glace)** : Blizzi, Stalgamin, Sorbébé  
- **Carburant (Feu)** : Poussifeu, Funécire, Chamallot  
- **Brassage (Dragon)** : Minidraco, Coupenotte, Griknot  

### 📦 Collecte
- **Miel** : Apitrini ou Apireine
- **Pêche** : un Pokémon de type Eau dans l’eau
- **Butin de Ramassage** : un Pokémon doté du talent **Ramassage**
- **Butin de Plongée** : un Pokémon dans l’eau qui connaît **Plongée**
- **Collecte des objets au sol** : un Pokémon de type Psy

### 🛠️ Support
- **Soins** : un Pokémon qui connaît une capacité prise en charge, comme **Vœu**, **Soin** ou **Fontaine de Vie**, peut soigner les joueurs proches.
- **Extinction (Eau)** : Carapuce, Tiplouf, Moustillon  

---

## ☝🏼 Conseils

{% hint style="success" %}
### ✅ Conseils pratique :

- Pour administrer un serveur, réglez la recherche dans `cobbleworkers.json` dans le dossier `config/cobbleworkers/` et définissez l’éligibilité des tâches dans un datapack.
- Choisissez un Pokémon qui répond aux conditions de la tâche souhaitée.
- Spécialisez les rôles pour gagner en efficacité
- Placez des soigneurs dans les zones fréquentées
</p>
{% endhint %}

---

{% hint style="success" %}
## Nous contacter

<p align="center">
Si vous avez des questions, des suggestions ou des modifications à proposer, n'hésitez pas à nous rejoindre sur <a href="https://discord.gg/kb8NSTF45n">Discord</a> et à contacter directement <strong>@FabLeKebab</strong> sur le serveur pour tout ce qui concerne le wiki, ou <strong>@Levels</strong> pour tout ce qui concerne le modpack.
</p>
{% endhint %}
