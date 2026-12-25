# Boutique Office Square (proposition)

Façade de boutique en ligne : 141 pages statiques. Le panier reste sur l'appareil du client. La commande et le projet partent vers le back-office quand il est branché, ou par WhatsApp et e-mail.

V1 : branche `main`, étiquette `V1`. V2 : branche `v2` (nouvelle interface, vue 3D de 33 produits, envoi au back-office).

## Ouvrir

- **Sans rien installer** : ouvrir `index.html` dans le dossier `office-square-site`.
- **Pour développer** (Node 22) : `npm install`, puis `npm run dev`.
- **Pour publier** : `npm run build`, puis mettre le dossier `dist/` sur n'importe quel hébergement de fichiers.

## En ligne

| Branche | Adresse |
| --- | --- |
| `main` (V1) | https://wissemmlouka.github.io/office-square-website/ |
| `v2` | https://wissemmlouka.github.io/office-square-website/v2/ |

Chaque envoi sur `v2` met à jour le dossier `v2/` de la branche `gh-pages`, sans toucher à la V1 (`.github/workflows/publier.yml`). Attention : le workflow de la V1, sur `main`, vide toute la branche `gh-pages`. Après un envoi sur `main`, relancer celui de `v2`. La maquette garde le bandeau « Maquette » et demande aux moteurs de recherche de ne pas l'indexer.

### Adresse sans « github » : Cloudflare Pages

Créer un projet Pages relié à ce dépôt, avec ces réglages (aucune variable à ajouter) :

| Réglage | Valeur |
| --- | --- |
| Project name | `office-square-demo`, qui donne `https://office-square-demo.pages.dev` si le nom est libre |
| Production branch | `v2` |
| Build command | `npm run build` |
| Build output directory | `dist` |

Chaque envoi sur `v2` met ensuite cette adresse à jour. Le site y est à la racine, sans sous-dossier. Pour une adresse à soi, ajouter le domaine dans « Custom domains » et la variable `PUBLIC_SITE_URL`.

## Ce qui se change facilement

| Quoi | Où |
| --- | --- |
| Prix | `src/data/prix.json` : `{ "RHEA-GMW": 1250 }`, en dinars. Le prix apparaît partout, et « Demander mon prix » devient « Commander » quand tout le panier a un prix. |
| Téléphone, WhatsApp, e-mail, adresse, horaires, réseaux | `src/config.ts` |
| Produits, versions, coloris | `src/data/sieges.ts` et `src/data/mobilier.ts` |
| Rayons et filtres | `src/data/categories.ts` |
| Guides | `src/data/conseils.ts` |
| Mode maquette (pages non indexées, exemples visibles) | `PUBLIC_MAQUETTE=false` (voir `.env.example`), seulement après validation par Office Square |

Les anciennes adresses du site et leurs remplaçantes sont dans `docs/redirections.csv`.

## Brancher le back-office

1. Le back-office expose `POST /demandes` selon `docs/api/openapi.yaml` (exemples : `docs/api/exemple-*.json`).
2. Construire le site avec `PUBLIC_API_URL=https://adresse-du-back-office`. Sur GitHub, c'est la variable de dépôt `PUBLIC_API_URL`.
3. Le back-office autorise l'adresse du site en CORS.

Pour essayer sans back-office : `npm run api:essai`, puis `PUBLIC_API_URL=http://localhost:4500/api npm run dev`. Ce récepteur vérifie la demande et l'affiche, sans rien garder.

Le client voit « Demande reçue » seulement si le serveur a renvoyé une référence. En cas de panne, le panier reste et un nouvel essai ne crée pas de doublon. Sans adresse, la maquette montre la demande sans l'envoyer, et le site final garde seulement WhatsApp et e-mail.

## Vidéos de produit

Un produit peut être montré en vidéo, en 3D, ou les deux : la fiche propose seulement ce qui existe. Pour une vidéo, déposer le `.mp4` (H.264) et son image d'ouverture dans `public/videos/`, puis ajouter sa ligne dans `src/data/videos.json`. `etapes` (moments cliquables et sous-titres) et `note` sont facultatifs. La vidéo de la cabine est le film du fabricant (cms.silen.com). Les trois autres sont des exemples montés à partir des photos et du modèle 3D.

Partenaires et témoignages : `src/data/confiance.ts`, repris mot pour mot d'office-square.tn. Les marques et les avis marqués « Exemple » sont fictifs : ils montrent les rangées bien remplies, ne comptent pas dans la note, disparaissent avec `EXEMPLES = false` dans ce fichier et ne sortent jamais hors maquette.

## Vue 3D

Les modèles sont dans `public/3d/`, reliés aux références par `src/data/trois-d.ts`. Ils sont dessinés d'après les photos et les dimensions du catalogue avec `tools/3d/` (Blender en Python) : ce sont des modèles indicatifs. Le moteur 3D se charge seulement quand une vue approche de l'écran ou est ouverte.

## Mettre en production

- Remplir `docs/A-CONFIRMER.md`, puis construire avec `PUBLIC_MAQUETTE=false`, `PUBLIC_SITE_URL` et `PUBLIC_API_URL`.
- Servir en HTTPS, avec compression, et un cache long pour `/img/`, `/3d/`, `/videos/` et `/fonts/`.
- Le serveur doit accepter les requêtes partielles (`Range`), pour avancer dans une vidéo.
- En-têtes conseillés : `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- Poser les redirections de `docs/redirections.csv`.

## Vérifier

`npm run check` (types), `npm test` (catalogue, recherche, prix, message), `npm run e2e` (parcours d'achat, envoi au back-office, vue 3D, toutes les pages à trois largeurs, accessibilité, ouverture sans serveur).

## À savoir

- Aucun prix, délai, stock ou garantie n'est inventé. Le bouton « Prix d'exemple » montre 1 000 DT partout, marqué « exemple » : ces montants ne partent jamais dans un message.
- Pas de paiement, de compte client ni de suivi de commande : ils viendront avec le back-office.
- Photos et logo appartiennent à Office Square et à ses fournisseurs. Leur accord est nécessaire avant toute mise en ligne.
- Images : `ORIGINALS=<dossier> node tools/images.mjs <id>` recadre et convertit une photo, sans retouche.
