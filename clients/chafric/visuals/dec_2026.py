"""CHAFRIC, décembre 2026: build the visuals for the posts that had none.

Usage:  python3 dec_2026.py <src_dir> <out_dir>

<src_dir> holds the photos named below (copied from the Drive folder
"CHAFRIC / 01 - Visuels et photos / Decembre 2026"). Drive original names are in
the comments so the run can be repeated.

Photo choices follow the rules in clients/chafric/README.md: adults only, no
names on faces, no minors (Relève Jeunesse = graphic cards only).
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import cards as c  # noqa: E402

SRC = Path(sys.argv[1])
OUT = Path(sys.argv[2])


def p(name):
    return str(SRC / name)


def out(name):
    return str(OUT / name)


# ---------------------------------------------------------------- DEC-13
# Salon de la Femme de Québec, 21-22 nov. Drive: "Salon de la Femme Québec 2026"
# WA0039 trio, WA0035 Kara, WA0037 artisanat, WA0041 MSO, WA0036 visiteuses.
# Skipped on purpose: WA0038 and WA0040 (a very young person is in frame).
def dec13():
    n = 7
    cs = [
        c.photo_cover(p("salon_39_trio.jpg"), "Salon de la Femme de Québec · 21-22 novembre",
                      "CHAFRIC à la conquête du marché de Québec",
                      "Six entrepreneures accompagnées", fx=0.5, fy=0.30, i=1, n=n),
        c.photo_card(p("salon_35_kara.jpg"), "ExpoCité · Québec", "Une vitrine pour promouvoir leurs produits",
                     fx=0.40, i=2, n=n),
        c.photo_card(p("salon_37_artisanat.jpg"), "Artisanat et accessoires", "Élargir leur clientèle",
                     fx=0.50, i=3, n=n),
        c.photo_card(p("salon_41_mso.jpg"), "Parfums et senteurs", "Créer de nouvelles occasions d'affaires",
                     fx=0.52, i=4, n=n),
        c.photo_card(p("salon_36_visiteuses.jpg"), "Sur le plancher du Salon", "Des visiteuses curieuses, de vraies rencontres",
                     fx=0.45, i=5, n=n),
        c.stat_card("30 000+", "visiteurs aux Salons de la Femme",
                    "Avec les Salons de Montréal et de Québec, nos entrepreneures accèdent à un grand bassin de clientèle. "
                    "Parce qu'accompagner, c'est aussi aider à vendre.", tag="Un bassin de clientèle", i=6, n=n),
        c.cta_card("Conquérez de nouveaux marchés",
                   "Inscrivez-vous à notre programme d'accompagnement à la commercialisation et au développement des marchés.",
                   "cifa@chafric.ca", i=7, n=n),
    ]
    names = ["01_couverture", "02_kara", "03_artisanat", "04_parfums", "05_visiteuses", "06_chiffre", "07_appel"]
    for im, nm in zip(cs, names):
        c.save_jpg(im, out(f"DEC-13_{nm}.jpg"))


# ---------------------------------------------------------------- DEC-20
# LinkedIn, Congrès pancanadien de la diaspora africaine, Sénat, 23 oct.
# Drive: "Rayonnement - Stratégie du Canada pour l'Afrique" WA0064, 69, 68, 62.
# Photos carry a "© emilevitus" credit line: keep it, do not crop it out.
def dec20():
    for src, nm in [("ott_64_groupe.jpg", "01_groupe"), ("ott_69_panel.jpg", "02_panel"),
                    ("ott_68_drapeaux.jpg", "03_drapeaux"), ("ott_62.jpg", "04_intervention")]:
        c.linkedin_photo(p(src), out(f"DEC-20_{nm}.jpg"))


# ---------------------------------------------------------------- DEC-15
# Relève Jeunesse (12-17 ans): graphic cards only, no photos of minors.
def dec15():
    n = 7
    cs = [
        c.text_card("Relève Jeunesse · 12 à 17 ans", "Un automne où la parole des jeunes compte",
                    "Prendre racine pour entreprendre son avenir.", dark=True, i=1, n=n),
        c.text_card("Journée mondiale de la santé mentale", "Art-thérapie",
                    "Dix jeunes ont créé, parlé de ce qu'ils vivent, de l'estime de soi et de la beauté : "
                    "chaque personne a sa propre valeur.", date="10 octobre", i=2, n=n),
        c.text_card("Ciné-débat", "Mixtape",
                    "Peinture, projection et débat sur l'identité, l'amitié et la résilience : on peut traverser "
                    "les épreuves et trouver sa lumière, surtout quand on est bien entouré.", date="31 octobre", i=3, n=n),
        c.text_card("Tribune des idées", "Open Mic",
                    "Slam, prises de parole, opinions ou humour : chaque jeune choisit sa façon de s'exprimer, "
                    "gagne en confiance et apprend à écouter.", date="14 novembre", i=4, n=n),
        c.text_card("Éveil entrepreneurial", "Mon budget, mon projet",
                    "Revenus et dépenses, besoin ou envie, épargne, puis le budget de démarrage d'un projet.",
                    date="20 novembre", i=5, n=n),
        c.quote_card("Il y aura toujours un moment où les choses iront bien.",
                     "Une participante, atelier d'art-thérapie", i=6, n=n),
        c.text_card("Et la suite ?", "Leur parole guide nos actions",
                    "De nouveaux ateliers arrivent : estime de soi, gestion des conflits sans violence, "
                    "dialogue parents-ados et motivation.", dark=True, i=7, n=n),
    ]
    names = ["01_couverture", "02_art-therapie", "03_cine-debat", "04_open-mic", "05_eveil", "06_citation", "07_suite"]
    for im, nm in zip(cs, names):
        c.save_jpg(im, out(f"DEC-15_{nm}.jpg"))


# ---------------------------------------------------------------- DEC-09
# Bilan 2026. Hub CHAFRIC removed (postponed), replaced by Salon + Congrès.
# Graduation and Relève Jeunesse stay graphic: the audience photos show a young
# person who may be a minor, and Relève Jeunesse never shows minors.
def dec09():
    n = 8
    cs = [
        c.photo_cover(p("marche_07.jpg"), "Bilan 2026", "2026, ce qu'on a bâti ensemble",
                      "Merci à notre communauté, à nos entrepreneur·e·s et à nos partenaires.", fx=0.5, fy=0.45, i=1, n=n),
        c.stat_card("16", "diplômé·e·s honoré·e·s le 9 octobre",
                    "Sur 30 entrepreneur·e·s accompagné·e·s en 2025-2026 (Parcours Émergence et Agro). "
                    "Les Parcours Émergence et Croissance 2026-2027 ont démarré.", tag="Graduation", i=2, n=n),
        c.photo_card(p("salon_39_trio.jpg"), "21 et 22 novembre · ExpoCité", "Six entrepreneures au Salon de la Femme de Québec",
                     fx=0.5, fy=0.35, i=3, n=n),
        c.photo_card(p("ott_68_drapeaux.jpg"), "Rayonnement pancanadien", "Au Sénat du Canada pour le lancement du CPDA",
                     fx=0.52, i=4, n=n),
        c.photo_card(p("marche_01.jpg"), "Marché de Noël du Fonds Afro-Entrepreneurs", "Six entrepreneures, une nouvelle vitrine",
                     fx=0.5, i=5, n=n),
        c.stat_card("4", "activités pour la Relève Jeunesse",
                    "Art-thérapie, ciné-débat, Open Mic et Éveil entrepreneurial : un espace où la parole des 12-17 ans compte.",
                    tag="Relève Jeunesse", dark=False, i=6, n=n),
        c.text_card("Club d'affaires PAMOJA", "Ensemble, c'est PAMOJA",
                    "Un espace de réseautage, de maillage et d'entraide pour les entrepreneurs. Lancement le "
                    "13 décembre, au restaurant Le Cauris.", dark=False, i=7, n=n),
        c.cta_card("Merci.", "Rien de tout cela n'existerait sans vous. On continue en 2027, ensemble.",
                   "info@chafric.ca", i=8, n=n),
    ]
    names = ["01_couverture", "02_graduation", "03_salon", "04_congres", "05_marche", "06_releve", "07_pamoja", "08_merci"]
    for im, nm in zip(cs, names):
        c.save_jpg(im, out(f"DEC-09_{nm}.jpg"))


# ---------------------------------------------------------------- DEC-10
# Vœux des Fêtes: stories 1 and 2. Story 3 (bureaux fermés) waits for the dates.
def dec10():
    s1 = c.story("Joyeuses Fêtes", "De la part de toute l'équipe CHAFRIC. Repos, chaleur et beaux moments en famille.",
                 kicker="Vœux 2026")
    s2 = c.story("Merci pour 2026", "", kicker="Ce qu'on a bâti ensemble", stats=[
        ("30", "entrepreneur·e·s accompagné·e·s en 2025-2026"),
        ("16", "diplômé·e·s honoré·e·s le 9 octobre"),
        ("50+", "organisations réunies au Sénat pour le lancement du CPDA"),
    ])
    c.save_jpg(s1, out("DEC-10_story_01_joyeuses-fetes.jpg"))
    c.save_jpg(s2, out("DEC-10_story_02_merci-2026.jpg"))


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    dec13()
    dec20()
    dec15()
    dec09()
    dec10()
    print("done", sorted(x.name for x in OUT.iterdir()))
