# Seydou & Habi · Invitation de mariage

Invitation en ligne inspirée de l'affiche : une enveloppe rouge fleurie (roses et bagues) s'ouvre,
la carte en sort, fait un tour complet sur elle-même, puis les textes de l'affiche s'écrivent
ligne après ligne, en musique.

Site statique : HTML, CSS et JavaScript, sans dépendance ni étape de construction.

## Voir le site en local

```powershell
python -m http.server 5526
```

Puis ouvrir http://localhost:5526

## Modifier le contenu

- Textes et date : `index.html` (la date est sous le commentaire « DATE », les téléphones sous « Numéros à appeler »)
- Couleurs et tailles : `css/style.css`
- Rythme de l'ouverture : objet `T` dans `js/main.js`, en millisecondes
- Rotation de la carte : fonction `trajetCarte` dans `js/main.js`
- Affiche d'origine : `assets/originaux/affiche.jpg`
- Après une modification du CSS ou du JS, augmenter le numéro `?v=` dans `index.html`.

## Musique de fond

`assets/audio/kora-seydou-habi.mp3` est une composition originale (kora, flûte, cordes, calebasse),
entièrement synthétisée par `tools/composer-musique.mjs` : aucun échantillon extérieur, aucun crédit à afficher.
Elle démarre seule si le navigateur l'autorise, sinon au toucher de l'enveloppe.

## Mise en ligne (GitHub Pages)

Publié depuis la branche `main`, dossier racine : https://allomoh.github.io/mariage-seydou-habi/
