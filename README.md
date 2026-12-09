# Capy Onsen ♨

Un petit jeu de puzzle tout doux pour mobile : range les capybaras par trois sur les étagères en bambou et envoie-les se prélasser dans les bains chauds du jardin japonais.

## Lancer le jeu

Aucune dépendance, aucun fichier externe : tout est dessiné en SVG et toute la musique est générée avec la Web Audio API.

- **Le plus simple :** ouvrir `index.html` dans un navigateur.
- **Sur téléphone :** servir le dossier en local, par exemple `python3 -m http.server 8000`, puis ouvrir `http://<ip-de-ton-ordi>:8000` sur le téléphone. Avec « Ajouter à l'écran d'accueil », le jeu s'ouvre en plein écran.

Sur ordinateur, le jeu s'affiche dans un cadre de la taille d'un téléphone, au centre de l'écran. Il se joue à la souris.

## Comment jouer

1. **Touche un capy** (il sautille), puis **touche une autre étagère** qui a une place libre : il s'y déplace. Tu peux aussi le **glisser-déposer**.
2. **Trois capys identiques** sur la rangée avant d'une étagère forment un trio : ils s'envolent !
3. Les **3 bassins** en haut sont des commandes. Si le trio correspond à un bassin, il plonge dedans : bonus de points et **+5 s**. Le bassin prend ensuite une nouvelle commande. Sinon, les capys disparaissent dans un nuage de cœurs (moins de points).
4. Les trios faits à moins de 4 s d'intervalle déclenchent des **combos** (les notes montent à chaque trio).
5. **Victoire :** il ne reste plus aucun capy. **Défaite :** le temps est écoulé, ou toutes les places sont prises sans trio possible.
6. Tu gagnes 1 à 3 **étoiles** selon le temps restant (ou, en mode détente, selon le nombre de coups), et des **feuilles 🍃**.

Chaque type de capy a sa propre couleur **et** son propre accessoire : yuzu, couronne de fleurs, serviette, lunettes de soleil, chapeau fraise, nœud, feuille, écharpe, canard en plastique, barrette étoile.

### Coups de pouce (achetables avec les feuilles 🍃)

| Bouton | Effet | Prix |
|---|---|---|
| **Sieste** | Annule le dernier déplacement | 30 🍃 |
| **Éclaboussure** | Mélange tous les capys visibles qui peuvent bouger, en favorisant les paires | 50 🍃 |
| **Serviette** | Ajoute une étagère bonus de 3 places pour le niveau (une par niveau) | 60 🍃 |
| **Thé chaud** | Met le minuteur en pause 15 s | 40 🍃 |

Quelques coups de pouce sont offerts au départ.

### Obstacles (introduits petit à petit, avec une astuce à leur première apparition)

- **Rangées arrière** (dès le niveau 3) : des capys attendent, en transparence, derrière l'étagère. Vide la rangée avant pour les faire avancer. Un badge « +N » indique les capys cachés plus loin.
- **Caisses en bois** (dès le niveau 8) : l'étagère s'ouvre après N trios, faits n'importe où.
- **Capys endormis** (dès le niveau 12, « Zzz ») : ils ne bougent pas tant qu'un trio n'a pas été fait sur leur étagère ou sur une étagère voisine.
- **Bulles mystère** (dès le niveau 16, « ? ») : le capy se révèle quand on le déplace ou quand un trio est fait à côté.

### Mécaniques de réflexion (niveaux avancés)

- **Capy en bouée** (dès le niveau 22) : installé dans sa bouée rayée, il **ne bouge jamais**. Son trio doit se former sur son étagère : il faut y amener deux copains identiques et donc libérer la place autour de lui.
- **Niveaux énigme** (25, 30, 35… et environ 1 sur 4 en mode infini, patte violette sur la carte) : pas de minuteur, mais un **nombre de coups limité**. Un trio envoyé dans un bassin rapporte **+1 coup**, et le Thé chaud donne +3 coups. Les étoiles dépendent du nombre de coups utilisés.
- **Portillon fleuri** (dès le niveau 26) : l'étagère s'ouvre seulement après un **trio du capy dessiné sur le portillon**. Il faut donc choisir l'ordre de ses trios.
- **Toboggan** (dès le niveau 30) : on peut y **déposer** des capys, mais **jamais les reprendre**. Chaque dépôt engage pour la suite : on n'y met que ce qui formera un trio.

Il y a **50 niveaux** de base, puis un **mode infini** avec des niveaux générés sans fin. Le **mode détente** (dans les Paramètres) supprime le minuteur.

## Paramètres

Musique, effets sonores, vibrations, mode détente, réinitialisation de la progression. La progression est enregistrée dans le `localStorage` du navigateur.

## Organisation du code

```
index.html        structure des écrans (titre, carte, jeu, modales)
style.css         styles, animations CSS, mise en page mobile
js/levels.js      génération procédurale des niveaux (RNG à graine) + solveur
js/art.js         dessins SVG des capybaras et des icônes
js/audio.js       musique lo-fi kalimba procédurale + effets sonores (Web Audio)
js/game.js        logique de jeu, interactions, effets, écrans
tests/check-levels.js  vérification automatique des niveaux (Node)
```

### Des niveaux toujours faisables

Chaque niveau est créé à partir d'une graine (le numéro du niveau), donc il est identique à chaque partie. Le générateur :

- ne place que des types en multiples de 3 ;
- laisse au moins 3 à 5 places libres sur les étagères ouvertes ;
- évite les trios déjà formés au départ ;
- **vérifie chaque niveau avec un solveur** (recherche en profondeur avec heuristique et mémoïsation) qui tient compte des rangées arrière, des caisses, des capys endormis, des bouées, des portillons et des toboggans. Si le solveur ne trouve pas de solution, le générateur essaie une autre graine, puis assouplit progressivement les contraintes.

Pour vérifier les niveaux : `node tests/check-levels.js 60`

Pour que la campagne se charge instantanément, la graine gagnante de chaque niveau est enregistrée dans la table `HINTS` de `js/levels.js`. Si le générateur change, régénérer la table avec `node tests/check-levels.js --hints` et la recopier.

## Version fichier unique

`dist/capy-onsen.html` contient tout le jeu (HTML, CSS, JS) dans un seul fichier :
il suffit de l'ouvrir dans un navigateur, ou de l'héberger n'importe où.
