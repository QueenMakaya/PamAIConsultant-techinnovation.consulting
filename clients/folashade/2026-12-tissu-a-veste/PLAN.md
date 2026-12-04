# Folashade · Du tissu à la veste (déc. 2026)

Source : photos et vidéos WhatsApp du 1er déc. 2026 (Drive). Veste rouge : tissu + vidéo de coupe
(VID-WA0011) + 4 photos. Veste noire : tissu + vidéo d'entoilage au fer (VID-WA0017) + 2 photos.

## Livrables (`out/`)
| Fichier | Format | Où |
|---|---|---|
| `reels/folashade-reel-rouge.mp4` (25 s) | 1080×1920 | Reel IG + Reel FB |
| `reels/folashade-reel-noir.mp4` (19 s) | 1080×1920 | Reel IG + Reel FB |
| `reels/*-cover.jpg` | 1080×1920 | Couverture des Reels |
| `stories/folashade-{rouge,noir}-avant-apres.png` | 1080×1920 | Story IG + Story FB + Post FB |
| `stories/folashade-{rouge,noir}-veste-N.png` | 1080×1920 | Stories IG/FB |
| `photos/*.jpg` | retouchées | Boutique en ligne, réutilisation |

Structure des Reels : tissu (accroche) → confection avec sous-titres → « Et voilà le résultat » →
photos portées → carte finale (logo, « Découvre la collection · lien en bio », folashadewax.com).
Musique (4 déc.) : pistes afrobeat Pixabay choisies par Pam (Drive « MUSIC DOWNLOADED / AFROBEAT ») ajoutées avec `../add_music.sh` → `reels/*-music.mp4` (+ `-music-web.mp4` pour Drive/Airtable). Rouge : sub_clair « Afrobeat » dès 16 s ; noire : « Afro House x Afro Beat Mastery » dès 8 s ; bijoux : kulakovka « Afrobeat » dès 0 s. Volume −14 LUFS, fondu entrée/sortie. Ce sont ces versions à publier.

CTA : le blazer rouge est épuisé (commentaire de Solange, 10 déc. dans Airtable), donc toutes les fins disent « Découvre la collection · lien en bio ».

**Validation (3 déc.)** : 6 publications ajoutées au calendrier Airtable « À valider » (6 → 10 déc.), visuels dans le Drive de Solange, courriel envoyé. Le programme Metricool quotidien (17 h 41) les programme dès qu'elles sont approuvées.

## À valider avant publication
- Prix des vestes (rien n'est affiché, je n'ai pas de prix courant ; le 100 $ du Vendredi fou était promo).
- Noms des modèles / mannequins à identifier (@) s'ils veulent être tagués.
- « confectionnée par Folashade » : confirmer que c'est bien l'atelier de Solange dans les vidéos.

## Ordre de publication suggéré
1. J1 : Reel rouge + Story avant/après rouge (+ Post FB avec l'avant/après).
2. J2-J3 : Stories rouge veste 1 → 4.
3. J4 : Reel noir + Story avant/après noire (+ Post FB).
4. J5 : Stories noir veste 1 → 2.

## Légendes
**Reel rouge (IG/FB)**
Ce wax rouge, on l'a vu passer de la table de coupe… à ta garde-robe. ✂️❤️
Chaque pièce est tracée, coupée et assemblée avec soin pour une veste qui se porte partout : au bureau, en sortie, avec un jean ou un pantalon blanc.
Le blazer rouge est épuisé (merci!) : découvre le reste de la collection · lien en bio 🛍️
#Folashade #WaxMontreal #ModeAfricaine #FaitMain #DuTissuALaVeste #MontrealFashion #VesteWax

**Reel noir (IG/FB)**
Du noir, du blanc… et une veste qui a du caractère. 🖤🤍
Coulisses de l'atelier : l'entoilage pressé au fer, l'étape invisible qui fait qu'une veste garde sa forme, jour après jour.
La veste noire Folashade · disponible sur folashadewax.com (lien en bio)
#Folashade #WaxMontreal #ModeAfricaine #FaitMain #DuTissuALaVeste #Atelier #VesteWax

**Post FB (avant/après)**
Du tissu au résultat ✨ Laquelle tu choisis : la rouge ou la noire? Dis-le-nous en commentaire 👇
Magasine en ligne : folashadewax.com

## Refaire les visuels
```
cd build && npm i @fontsource/dm-serif-display @fontsource/inter
cd .. && python3 build/enhance.py          # photos retouchées
cd build && python3 scenes.py && node shot.js && python3 reel.py
```
