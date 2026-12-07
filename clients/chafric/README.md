# CHAFRIC (Chantier d'Afrique du Canada)

Gestion des réseaux sociaux par Tech Innovation Consulting. Tâche **mensuelle et répétée**.

## Cycle mensuel (Drive : « CHAFRIC TIC Plan mise en oeuvre »)
- CHAFRIC dépose ses informations avant le 15 ; TIC prépare avant le 25.
- Validation client sous 48 h ouvrables (avant le 28) ; programmation seulement après approbation.
- Rapport mensuel au 5e jour ouvrable ; contenu de l'infolettre avant le 10, test le 15.

## Où est quoi
- Calendrier : Airtable « CHAFRIC – Client Hub » (appNTAdE5R06eHkFF), table Calendrier. Portail de validation : /validation?token=… (voir docs/CONTENT-OPS.md). Ne jamais partager le jeton hors du client.
- Photos : Drive, CHAFRIC / « 01 - Visuels et photos » / <Mois AAAA>. Le dossier « 02 - Logos et charte graphique » est vide : `cards.py` utilise un logotype texte provisoire.

## Produire les visuels du mois
1. Copier les photos choisies du Drive dans un dossier local, avec des noms courts.
2. Dupliquer `visuals/dec_2026.py` en `<mois>_<année>.py` et adapter les cartes. `visuals/cards.py` contient la charte (marine, or, rouge, Bebas Neue + Montserrat) : carrousel 1080x1350, story 1080x1920, photos LinkedIn ≤ 1600 px.
3. `python3 <mois>_<année>.py <dossier_photos> <dossier_sortie>`
4. Joindre les fichiers au champ Visuels d'Airtable (URL publique ; hébergement temporaire dans `public/tmp-*` puis suppression), puis passer le statut à « Prêt ».

## Règles
- Français uniquement. Ton sobre pour les publications de Verdun (pas d'émojis festifs).
- Pas de photos de mineurs ; Relève Jeunesse = cartes graphiques seulement.
- Aucun texte entre crochets dans les légendes publiées.
- Ne jamais modifier l'affiche PAMOJA d'origine.
- Garder la mention « © emilevitus » sur les photos d'Ottawa.
