# Boutique Office Square (proposition)

Façade de boutique en ligne : 141 pages, sans serveur ni base de données. Le panier reste sur l'appareil du client et la commande part par WhatsApp ou par e-mail, depuis son propre compte.

## Ouvrir

- **Sans rien installer** : ouvrir `index.html` dans le dossier `office-square-site`.
- **Pour développer** (Node 22) : `npm install`, puis `npm run dev`.
- **Pour publier** : `npm run build`, puis mettre le dossier `dist/` sur n'importe quel hébergement de fichiers.

## En ligne

Chaque envoi sur `main` publie la maquette sur https://wissemmlouka.github.io/office-square-website/ (`.github/workflows/publier.yml`, branche `gh-pages`). Elle garde le bandeau « Maquette » et demande aux moteurs de recherche de ne pas l'indexer.

## Ce qui se change facilement

| Quoi | Où |
| --- | --- |
| Prix | `src/data/prix.json` : `{ "RHEA-GMW": 1250 }`, en dinars. Le prix apparaît partout, et « Demander mon prix » devient « Commander » quand tout le panier a un prix. |
| Téléphone, WhatsApp, e-mail, adresse, horaires, réseaux | `src/config.ts` |
| Produits, versions, coloris | `src/data/sieges.ts` et `src/data/mobilier.ts` |
| Rayons et filtres | `src/data/categories.ts` |
| Guides | `src/data/conseils.ts` |
| Bandeau « Maquette » et indexation | `PUBLIC_MAQUETTE=false` (voir `.env.example`), seulement après validation par Office Square |

Les anciennes adresses du site et leurs remplaçantes sont dans `docs/redirections.csv`.

## Vérifier

`npm run check` (types), `npm test` (catalogue, recherche, prix, message), `npm run e2e` (parcours d'achat, toutes les pages à trois largeurs, accessibilité, ouverture sans serveur).

## À savoir

- Aucun prix, délai, stock ou garantie n'est inventé. Le bouton « Prix d'exemple » montre 1 000 DT partout, marqué « exemple » : ces montants ne partent jamais dans un message.
- Pas de paiement, de compte client ni de suivi de commande : il faudra un back-office.
- Photos et logo appartiennent à Office Square et à ses fournisseurs. Leur accord est nécessaire avant toute mise en ligne.
- Images : `ORIGINALS=<dossier> node tools/images.mjs <id>` recadre et convertit une photo, sans retouche.
