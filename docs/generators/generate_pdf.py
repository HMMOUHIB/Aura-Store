# -*- coding: utf-8 -*-
from reportlab.lib.pagesizes import landscape, A4
from reportlab.lib import colors
from reportlab.lib.units import inch, cm
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import os

OUT  = r"C:\Users\hamza\Desktop\AURA_Chatbot_Presentation.pdf"
W, H = landscape(A4)   # 841 x 595 pts

# ── Palette ───────────────────────────────────────────────────
BG      = HexColor("#060610")
PURPLE  = HexColor("#7A2CFF")
PINK    = HexColor("#FF2BE3")
CYAN    = HexColor("#00D4FF")
WHITE   = HexColor("#FFFFFF")
GRAY    = HexColor("#AAAACC")
DCARD   = HexColor("#10102A")
GOLD    = HexColor("#FFD700")
GREEN   = HexColor("#00FF88")
ORANGE  = HexColor("#FF8800")
BLACK   = HexColor("#000000")

c = canvas.Canvas(OUT, pagesize=landscape(A4))

def page_bg():
    c.setFillColor(BG); c.rect(0, 0, W, H, fill=1, stroke=0)

def bar(x, y, w, h, col):
    c.setFillColor(col); c.rect(x, y, w, h, fill=1, stroke=0)

def card_box(x, y, w, h, fill=DCARD, border=PURPLE, bw=1.2):
    c.setFillColor(fill); c.rect(x, y, w, h, fill=1, stroke=0)
    c.setStrokeColor(border); c.setLineWidth(bw)
    c.rect(x, y, w, h, fill=0, stroke=1)

def oval_shape(x, y, w, h, col):
    c.setFillColor(col); c.ellipse(x, y, x+w, y+h, fill=1, stroke=0)

def write(text, x, y, size=11, color=WHITE, bold=False, align="left", font="Helvetica"):
    f = font+"-Bold" if bold and font == "Helvetica" else font
    try:
        c.setFont(f, size)
    except:
        c.setFont("Helvetica-Bold" if bold else "Helvetica", size)
    c.setFillColor(color)
    if align == "center":
        c.drawCentredString(x, y, text)
    elif align == "right":
        c.drawRightString(x, y, text)
    else:
        c.drawString(x, y, text)

def write_wrap(text, x, y, w, size=10, color=GRAY, leading=14):
    words = text.split()
    line  = ""
    cy    = y
    c.setFont("Helvetica", size)
    c.setFillColor(color)
    for word in words:
        test = (line + " " + word).strip()
        if c.stringWidth(test, "Helvetica", size) < w:
            line = test
        else:
            c.drawString(x, cy, line)
            cy -= leading; line = word
    if line:
        c.drawString(x, cy, line)

def slide_header(num, title, accent):
    bar(0, H-6, W, 6, accent)
    bar(0, 0, W, 6, PINK)
    write(num, 18, H-26, size=9, color=accent, bold=True)
    write(title, 18, H-54, size=26, color=WHITE, bold=True)
    bar(18, H-60, 260, 3, accent)

# ══════════════════════════════════════════════════════════════
# SLIDE 1 — COUVERTURE
# ══════════════════════════════════════════════════════════════
page_bg()
bar(0, 0, 8, H, PURPLE)
bar(0, 0, W, 8, PINK)
bar(0, H-8, W, 8, PURPLE)

for i in range(6):
    r = 160 - i*20
    oval_shape(W-280-r, H/2-r, r*2, r*2, HexColor(f"#{max(0,0x7A-i*8):02x}10{max(0,0xFF-i*8):02x}"))
oval_shape(W-340, H-180, 130, 130, PINK)

write("PROJET E-COMMERCE  .  INTELLIGENCE ARTIFICIELLE",
      28, H-90, size=10, color=CYAN)
write("AURA AI",   28, H-160, size=62, color=WHITE, bold=True)
write("CHATBOT",   28, H-225, size=48, color=PINK,  bold=True)
bar(28, H-238, 340, 3, PURPLE)
write("Un assistant conversationnel intelligent integre a Aura Store",
      28, H-260, size=13, color=GRAY)
write("pour conseiller, guider et enchanter chaque client.",
      28, H-278, size=13, color=GRAY)
write("2025-2026  |  FastAPI . Groq LLaMA 3.1 . JavaScript . GSAP",
      28, 20, size=10, color=GRAY)
c.showPage()

# ══════════════════════════════════════════════════════════════
# SLIDE 2 — QU'EST-CE QUE AURA AI ?
# ══════════════════════════════════════════════════════════════
page_bg()
slide_header("01", "QU'EST-CE QUE AURA AI ?", PURPLE)

oval_shape(W-260, H-340, 200, 200, HexColor("#120830"))
write("Chat", W-170, H-210, size=48, color=PURPLE, align="center")

items = [
    ("Robot  Assistant Intelligent",
     "Propulse par LLaMA 3.1 via Groq — une IA ultra-rapide et naturelle.", PURPLE),
    ("Mode   Conseiller Mode",
     "Recommande des tenues, accessoires et looks adaptes a l'occasion.", PINK),
    ("Box    Support Client",
     "Suivi de commandes, panier, wishlist et promotions en temps reel.", CYAN),
    ("Star   Double Role",
     "Mode Utilisateur (style) / Mode Admin (analytics & gestion store).", GOLD),
]
for i, (title, body, accent) in enumerate(items):
    y = H - 110 - i*105
    card_box(18, y-75, W-280, 90, DCARD, accent)
    bar(18, y-75, 5, 90, accent)
    write(title, 34, y-20, size=12, color=accent, bold=True)
    write_wrap(body, 34, y-44, W-310, size=10, color=GRAY, leading=14)
c.showPage()

# ══════════════════════════════════════════════════════════════
# SLIDE 3 — TECHNOLOGIES
# ══════════════════════════════════════════════════════════════
page_bg()
slide_header("02", "TECHNOLOGIES UTILISEES", CYAN)

techs = [
    ("HTML + CSS + JS",  "Frontend",  "Interface du chatbot dans le navigateur", PURPLE),
    ("GSAP",             "Animation", "Ouverture fluide, particules, typewriter", PINK),
    ("marked.js",        "Markdown",  "Affiche les reponses formatees du bot",    CYAN),
    ("Python + FastAPI", "Backend",   "Recoit les messages et appelle l'IA",      GOLD),
    ("Groq LLaMA 3.1",   "IA Model",  "Genere les reponses en moins d'1 seconde", GREEN),
    ("JSON + REST API",  "Protocole", "Communication Frontend <-> Backend",       ORANGE),
]
cols = 3
cw   = (W - 50) / cols
ch   = 170

for i, (tech, cat, desc, accent) in enumerate(techs):
    col = i % cols; row = i // cols
    x = 18 + col * cw
    y = H - 100 - row * (ch + 14)
    card_box(x+2, y-ch, cw-8, ch, DCARD, accent)
    bar(x+2, y-ch+ch-5, cw-8, 5, accent)
    write(tech, x+14, y-30, size=13, color=WHITE, bold=True)
    write(cat,  x+14, y-50, size=10, color=accent, bold=True)
    write_wrap(desc, x+14, y-72, cw-22, size=10, color=GRAY, leading=14)
c.showPage()

# ══════════════════════════════════════════════════════════════
# SLIDE 4 — ARCHITECTURE
# ══════════════════════════════════════════════════════════════
page_bg()
slide_header("03", "ARCHITECTURE DU SYSTEME", PINK)

boxes = [
    (30,   "NAVIGATEUR",      "chatbot.html\nchatbot.js", "port 80 - XAMPP",  PURPLE),
    (222,  "BACKEND FASTAPI", "main.py\nPython+Uvicorn",  "port 8000",        PINK),
    (414,  "GROQ CLOUD",      "LLaMA 3.1 8B\nInstant",    "API Internet",     CYAN),
    (606,  "UTILISATEUR",     "Client / Admin\nPHP role",  "Session active",  GOLD),
]
bw2, bh2 = 185, 210
for i, (x, title, line1, line2, accent) in enumerate(boxes):
    y = H - 90
    card_box(x, y-bh2, bw2, bh2, DCARD, accent)
    bar(x, y-6, bw2, 6, accent)
    write(title, x+10, y-30, size=12, color=WHITE, bold=True)
    write(line1.split("\n")[0], x+10, y-54, size=10, color=GRAY)
    write(line1.split("\n")[1] if "\n" in line1 else "", x+10, y-70, size=10, color=GRAY)
    write(line2, x+10, y-bh2+14, size=9, color=accent, bold=True)
    if i < 3:
        write("->", x+bw2+4, y-bh2/2-100, size=20, color=accent, bold=True)

write("POST /chat (JSON)", 222, H-70, size=9, color=PURPLE, bold=True, align="center")
write("Prompt LLM",        414, H-70, size=9, color=PINK,   bold=True, align="center")
write("PHP Session",       606, H-70, size=9, color=GOLD,   bold=True, align="center")

write("XAMPP sert le frontend (port 80)  .  Uvicorn sert le backend (port 8000)  .  Groq est dans le cloud",
      W/2, 16, size=9, color=GRAY, align="center")
c.showPage()

# ══════════════════════════════════════════════════════════════
# SLIDE 5 — ETAPES DE FONCTIONNEMENT
# ══════════════════════════════════════════════════════════════
page_bg()
slide_header("04", "ETAPES DE FONCTIONNEMENT", GOLD)

steps = [
    ("01","Ouverture du Chat",
     "Clic sur l'icone AURA -> popup de bienvenue + chargement de l'historique localStorage.", PURPLE),
    ("02","Saisie du Message",
     "L'utilisateur tape sa question. Entree ou clic sur Envoyer -> message affiche instantanement.", PINK),
    ("03","Requete au Backend",
     "JavaScript envoie POST /chat avec le message, nom, email et role. Animation '...' apparait.", CYAN),
    ("04","Construction du Prompt",
     "FastAPI selectionne le prompt (User=conseiller mode / Admin=analyste) et injecte le contexte.", GOLD),
    ("05","Appel a l'IA Groq",
     "Le backend envoie le prompt a LLaMA 3.1 via l'API Groq. Reponse en moins d'une seconde.", GREEN),
    ("06","Affichage Typewriter",
     "Les points disparaissent. La reponse s'affiche mot par mot + chips de reponse rapide + son.", ORANGE),
]
cols2 = 2; sw = (W-44)/cols2; sh = 118
for i, (num, title, desc, accent) in enumerate(steps):
    col = i % cols2; row = i // cols2
    x = 18 + col*sw; y = H - 100 - row*(sh+10)
    card_box(x+2, y-sh, sw-6, sh, DCARD, accent)
    bar(x+2, y-sh, 38, sh, accent)
    write(num, x+2+19, y-sh/2-8, size=14, color=HexColor("#060610"), bold=True, align="center")
    write(title, x+50, y-24, size=12, color=WHITE, bold=True)
    write_wrap(desc, x+50, y-46, sw-70, size=10, color=GRAY, leading=14)
c.showPage()

# ══════════════════════════════════════════════════════════════
# SLIDE 6 — DEUX ROLES
# ══════════════════════════════════════════════════════════════
page_bg()
slide_header("05", "DEUX ROLES - DEUX PERSONNALITES", PINK)

half = (W-44)/2
# User
card_box(18, 30, half-6, H-100, DCARD, PURPLE)
bar(18, H-100+H-100-70, half-6, 5, PURPLE)
write("MODE UTILISATEUR", 30, H-90, size=14, color=PURPLE, bold=True)
bar(30, H-98, 200, 2, PURPLE)
user_rows = [
    ("Personnalite:", "Conseillere mode elegante, chaleureuse et aspirationnelle"),
    ("Sujets:",       "Tenues, accessoires, commandes, promotions, tailles"),
    ("Ton:",          "Chic, premium - jamais generique ni robotique"),
    ("Emojis:",       "Etoile Robe Chaussure Sac Fleur"),
    ("Chips:",        "Idees Tenues  .  Accessoires  .  Tendances"),
    ("Activation:",   "role = 'user' - depuis la session PHP"),
]
for i, (k, v) in enumerate(user_rows):
    y2 = H - 126 - i*58
    write(k, 30, y2, size=10, color=CYAN, bold=True)
    write_wrap(v, 30, y2-16, half-50, size=10, color=GRAY, leading=14)

# Admin
ax = 18 + half + 8
card_box(ax, 30, half-6, H-100, DCARD, PINK)
bar(ax, H-100+H-100-70, half-6, 5, PINK)
write("MODE ADMIN", ax+12, H-90, size=14, color=PINK, bold=True)
bar(ax+12, H-98, 160, 2, PINK)
admin_rows = [
    ("Personnalite:", "Analyste pro, data-driven, concis et structure"),
    ("Sujets:",       "KPIs, ventes, stocks, utilisateurs, revenus"),
    ("Ton:",          "Professionnel, analytique - chiffres mis en avant"),
    ("Emojis:",       "Graphique Alerte Check Colis Utilisateurs"),
    ("Chips:",        "Stats Ventes  .  Stock Bas  .  Utilisateurs"),
    ("Activation:",   "role = 'admin' - depuis la session PHP"),
]
for i, (k, v) in enumerate(admin_rows):
    y2 = H - 126 - i*58
    write(k, ax+12, y2, size=10, color=CYAN, bold=True)
    write_wrap(v, ax+12, y2-16, half-50, size=10, color=GRAY, leading=14)
c.showPage()

# ══════════════════════════════════════════════════════════════
# SLIDE 7 — FONCTIONNALITES
# ══════════════════════════════════════════════════════════════
page_bg()
slide_header("06", "FONCTIONNALITES CLES", CYAN)

feats = [
    ("Historique Persistant", "Conversation sauvegardee en localStorage - rechargee a chaque visite.", PURPLE),
    ("Animation Typewriter",  "Les reponses s'affichent mot par mot pour une experience premium.", PINK),
    ("Quick Reply Chips",     "Boutons contextuels generes selon les mots-cles du message.", CYAN),
    ("IA Multi-Roles",        "Personnalite differente selon que l'utilisateur est client ou admin.", GOLD),
    ("Particules Animees",    "Canvas HTML5 avec 65 particules flottantes - coherent avec le design.", GREEN),
    ("Son de Notification",   "Feedback audio subtil via Web Audio API - zero dependance externe.", ORANGE),
    ("Support Markdown",      "Le bot repond avec gras, listes, liens - rendu par marked.js.", PURPLE),
    ("Integration PHP",       "Nom, email et role injectes automatiquement depuis la session PHP.", PINK),
]
cols3 = 4; fw = (W-44)/cols3; fh = 128
for i, (title, desc, accent) in enumerate(feats):
    col = i % cols3; row = i // cols3
    x = 18 + col*fw; y = H - 90 - row*(fh+14)
    card_box(x+2, y-fh, fw-6, fh, DCARD, accent)
    bar(x+2, y-fh+fh-5, fw-6, 5, accent)
    write(title, x+10, y-22, size=11, color=WHITE, bold=True)
    write_wrap(desc, x+10, y-42, fw-18, size=9, color=GRAY, leading=13)
c.showPage()

# ══════════════════════════════════════════════════════════════
# SLIDE 8 — PREREQUIS & DEMARRAGE
# ══════════════════════════════════════════════════════════════
page_bg()
slide_header("07", "PREREQUIS & DEMARRAGE", GREEN)

# Terminal
card_box(18, 40, W*0.56, H-110, BLACK, GREEN)
bar(18, H-110+H-110-70+30, W*0.56, 22, HexColor("#1A1A2E"))
write("  Terminal - PowerShell", 26, H-98, size=9, color=GRAY)

code_lines = [
    ("# Etape 1 - Installer les dependances",          GRAY),
    ("pip install fastapi uvicorn groq pydantic",      GREEN),
    ("",                                               WHITE),
    ("# Etape 2 - Aller dans le dossier backend",      GRAY),
    (r"cd c:\xampp\htdocs\aura_store\chatbot\backend", CYAN),
    ("",                                               WHITE),
    ("# Etape 3 - Lancer le serveur IA",               GRAY),
    ("python -m uvicorn main:app --reload --port 8000",PINK),
    ("",                                               WHITE),
    ("# Etape 4 - Ouvrir dans Chrome",                 GRAY),
    ("http://localhost/aura_store",                    GOLD),
    ("# -> Icone chatbot en bas a droite",             GREEN),
]
for i, (line, col) in enumerate(code_lines):
    write(line, 28, H-124 - i*27, size=9.5, color=col, font="Courier")

card_box(18, 40, W*0.56, 38, HexColor("#021A0a"), GREEN)
write("Test: GET http://localhost:8000/health  ->  {status: online, version: 2.0}",
      28, 52, size=9, color=GREEN, bold=True, font="Courier")

# Prereqs
rx = W*0.58 + 18
card_box(rx, 40, W-rx-18, H-110, DCARD, PURPLE)
write("PREREQUIS", rx+14, H-90, size=14, color=WHITE, bold=True)
bar(rx+14, H-98, 160, 2, PURPLE)

prereqs = [
    ("Python 3.10+",       "Langage du backend"),
    ("XAMPP (Apache)",     "Sert le site (port 80)"),
    ("Cle API Groq",       "Gratuit - console.groq.com"),
    ("pip",                "Gestionnaire paquets Python"),
    ("Navigateur moderne", "Chrome, Firefox, Edge"),
    ("Internet actif",     "Pour appeler l'API Groq"),
]
for i, (name, detail) in enumerate(prereqs):
    y2 = H - 122 - i*60
    c.setFillColor(GREEN); c.circle(rx+22, y2+2, 5, fill=1, stroke=0)
    write(name,   rx+34, y2, size=11, color=WHITE, bold=True)
    write(detail, rx+34, y2-16, size=9, color=GRAY)
c.showPage()

# ══════════════════════════════════════════════════════════════
# SLIDE 9 — MERCI
# ══════════════════════════════════════════════════════════════
page_bg()
bar(0, 0, 8, H, PURPLE)
bar(W-8, 0, 8, H, PINK)
bar(0, H-8, W, 8, PURPLE)
bar(0, 0, W, 8, PINK)

for i in range(6):
    r = 200 - i*25
    oc = max(0, 0x7A - i*10)
    oval_shape(W/2-r, H/2-r, r*2, r*2, HexColor(f"#{oc:02x}08{oc:02x}"))

write("MERCI !", W/2, H/2+40, size=76, color=WHITE, bold=True, align="center")
write("AURA AI  -  Fashion Intelligence", W/2, H/2-30, size=22, color=PINK, align="center", bold=True)
bar(W/2-140, H/2-45, 280, 3, CYAN)
write("Un chatbot intelligent  .  Une experience premium  .  La mode reinventee",
      W/2, H/2-70, size=12, color=GRAY, align="center")
write("Des questions ?", W/2, H/2-110, size=22, color=CYAN, bold=True, align="center")
write("Aura Store  |  2025 - 2026", W/2, 20, size=10, color=GRAY, align="center")
c.showPage()

# ── Save ──────────────────────────────────────────────────────
c.save()
print("PDF genere : " + OUT)
