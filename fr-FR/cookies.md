# Cookies et stockage local

**Dernière révision : 13 décembre 2026.**

Cette page décrit les mécanismes de stockage et de mesure identifiables dans le code du wiki Cobblemon Realms.

## Stockage sur votre navigateur

Le wiki utilise le **localStorage** pour conserver notamment le thème clair ou sombre, les favoris, les pages récemment consultées, certains caches de statut du serveur et le choix relatif aux statistiques facultatives. Ces éléments servent au fonctionnement des fonctionnalités demandées et ne constituent pas des identifiants publicitaires.

L'infrastructure Cloudflare peut utiliser des mécanismes techniques de sécurité. La liste exacte des éventuels cookies ajoutés par la plateforme dépend de la configuration réelle du service et **n'a pas été vérifiée ici**. Consultez la [politique relative aux cookies de Cloudflare](https://www.cloudflare.com/cookie-policy/).

## Mesure d'audience et recherche

La télémétrie applicative du wiki envoie des événements agrégés vers son backend D1 sans nécessiter de cookie statistique. Le texte des recherches reste dans le navigateur pour la recherche locale et la classification par sujet ; l'implémentation mise à jour n'envoie qu'une catégorie prédéfinie. Les recherches libres collectées avant cette modification restent dans D1 dans l'attente d'une décision de conservation approuvée séparément. Des retours facultatifs sur les articles peuvent aussi être enregistrés côté serveur. Voir la [Politique de confidentialité](/fr-FR/privacy-policy).

L'absence de cookie publicitaire ne signifie pas que toutes les données de navigation sont anonymes ni que les traitements échappent au RGPD.

## Contrôler les statistiques facultatives

Utilisez le bouton **Activer/Désactiver les statistiques facultatives** dans le pied de page. Le réglage est enregistré localement et empêche les futurs événements de télémétrie applicative et de recherche lorsqu'il est désactivé. Les signaux Global Privacy Control et Do Not Track sont également respectés.

Vous pouvez effacer les préférences locales dans les paramètres de données de site de votre navigateur, ce qui supprimera également les favoris et autres réglages enregistrés.

Un bandeau de consentement n'est pas automatiquement exigé pour les seuls stockages fonctionnels exemptés. Si des traceurs non essentiels sont ajoutés, le site devra recueillir un consentement préalable valable et permettre son retrait. Voir les [recommandations CNIL](https://www.cnil.fr/fr/cookies-et-autres-traceurs/que-dit-la-loi).
