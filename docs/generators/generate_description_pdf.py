# -*- coding: utf-8 -*-
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
from reportlab.pdfgen import canvas
from reportlab.lib.units import cm

OUT = r"C:\Users\hamza\Desktop\AURA_AI_Description.pdf"
W, H = A4  # 595 x 842 pts

BG     = HexColor("#060610")
PURPLE = HexColor("#7A2CFF")
PINK   = HexColor("#FF2BE3")
CYAN   = HexColor("#00D4FF")
WHITE  = HexColor("#FFFFFF")
GRAY   = HexColor("#AAAACC")
DCARD  = HexColor("#10102A")
GOLD   = HexColor("#FFD700")
GREEN  = HexColor("#00FF88")
ORANGE = HexColor("#FF8800")

c = canvas.Canvas(OUT, pagesize=A4)

def bg():
    c.setFillColor(BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)

def bar(x, y, w, h, col):
    c.setFillColor(col)
    c.rect(x, y, w, h, fill=1, stroke=0)

def card(x, y, w, h, fill=DCARD, border=PURPLE, bw=1.0):
    c.setFillColor(fill)
    c.rect(x, y, w, h, fill=1, stroke=0)
    c.setStrokeColor(border)
    c.setLineWidth(bw)
    c.rect(x, y, w, h, fill=0, stroke=1)

def write(text, x, y, size=11, color=WHITE, bold=False, align="left"):
    f = "Helvetica-Bold" if bold else "Helvetica"
    c.setFont(f, size)
    c.setFillColor(color)
    if align == "center":
        c.drawCentredString(x, y, text)
    else:
        c.drawString(x, y, text)

def write_wrap(text, x, y, max_w, size=10, color=GRAY, leading=16, bold=False):
    f = "Helvetica-Bold" if bold else "Helvetica"
    c.setFont(f, size)
    c.setFillColor(color)
    words = text.split()
    line = ""
    cy = y
    for word in words:
        test = (line + " " + word).strip()
        if c.stringWidth(test, f, size) < max_w:
            line = test
        else:
            c.drawString(x, cy, line)
            cy -= leading
            line = word
    if line:
        c.drawString(x, cy, line)
    return cy - leading

# ══════════════════════════════════════════════════════════════
# PAGE UNIQUE — DESCRIPTION AURA AI
# ══════════════════════════════════════════════════════════════
bg()

# Bandes décoratives
bar(0, H-6, W, 6, PURPLE)
bar(0, 0, W, 6, PINK)
bar(0, 0, 6, H, PURPLE)
bar(W-6, 0, 6, H, PINK)

# Cercles décoratifs header
for i in range(5):
    r = 90 - i*14
    oc = max(0, 0x7A - i*10)
    c.setFillColor(HexColor(f"#{oc:02x}10{oc:02x}"))
    c.ellipse(W-r-20, H-r-20, W-20, H-20, fill=1, stroke=0)

# ── HEADER ────────────────────────────────────────────────────
write("AURA AI", 24, H-55, size=38, color=WHITE, bold=True)
write("CHATBOT", 24, H-88, size=30, color=PINK, bold=True)
bar(24, H-96, 260, 3, PURPLE)
write("Description du projet  |  Aura Store  |  2025-2026",
      24, H-112, size=10, color=GRAY)

# ── SECTION 1 : Presentation generale ────────────────────────
y = H - 148
write("01  PRESENTATION GENERALE", 24, y, size=13, color=PURPLE, bold=True)
bar(24, y-6, W-48, 2, PURPLE)

card(24, y-82, W-48, 72, DCARD, PURPLE)
bar(24, y-82, 5, 72, PURPLE)
write_wrap(
    "AURA AI est un assistant conversationnel intelligent integre dans la plateforme "
    "e-commerce Aura Store. Il repose sur le modele de langage LLaMA 3.1 8B via l'API "
    "Groq et offre une experience de chat fluide, rapide et personnalisee, accessible "
    "depuis n'importe quelle page du site.",
    36, y-22, W-84, size=10.5, color=GRAY, leading=16
)

# ── SECTION 2 : Ce qu'il fait ────────────────────────────────
y = H - 260
write("02  CE QU'IL FAIT", 24, y, size=13, color=CYAN, bold=True)
bar(24, y-6, W-48, 2, CYAN)

services = [
    ("Conseils Mode",       "Recommande des tenues et accessoires selon le style, l'occasion ou la saison.", PURPLE),
    ("Suivi Commandes",     "Permet de suivre l'etat des commandes, acceder a l'historique et au panier.", PINK),
    ("Promotions & Deals",  "Met en avant les nouveautes, meilleures ventes et offres speciales du store.", CYAN),
    ("Assistance 24h/24",   "Repond instantanement a toute heure, sans attente, sans formulaire.", GOLD),
]
sw = (W-54) / 2
for i, (title, desc, accent) in enumerate(services):
    col = i % 2; row = i // 2
    x2 = 24 + col*(sw+6)
    y2 = y - 26 - row*82
    card(x2, y2-66, sw, 62, DCARD, accent)
    bar(x2, y2-66, 5, 62, accent)
    write(title, x2+14, y2-18, size=11, color=accent, bold=True)
    write_wrap(desc, x2+14, y2-36, sw-24, size=9.5, color=GRAY, leading=14)

# ── SECTION 3 : Ce qui le rend unique ────────────────────────
y = H - 480
write("03  CE QUI LE REND UNIQUE", 24, y, size=13, color=PINK, bold=True)
bar(24, y-6, W-48, 2, PINK)

card(24, y-108, W-48, 98, DCARD, PINK)
bar(24, y-108, 5, 98, PINK)

write("Mode Client :", 36, y-26, size=10, color=PURPLE, bold=True)
write_wrap(
    "Ton elegant, chaleureux et aspirationnel — comme un styliste personnel disponible a tout moment.",
    36, y-42, W-84, size=10, color=GRAY, leading=14
)
bar(36, y-62, W-90, 1, HexColor("#2A2A4A"))
write("Mode Admin :", 36, y-76, size=10, color=PINK, bold=True)
write_wrap(
    "Ton analytique et professionnel — statistiques de ventes, alertes stocks, activite utilisateurs.",
    36, y-92, W-84, size=10, color=GRAY, leading=14
)

write("Le nom, l'email et le role sont recuperes automatiquement depuis la session PHP.",
      36, y-114, size=9, color=CYAN)

# ── SECTION 4 : UX ────────────────────────────────────────────
y = H - 614
write("04  EXPERIENCE UTILISATEUR", 24, y, size=13, color=GOLD, bold=True)
bar(24, y-6, W-48, 2, GOLD)

ux = [
    ("Typewriter", "Reponses affichees mot par mot", PURPLE),
    ("Chips",      "Boutons de reponse rapide adaptatifs", PINK),
    ("Particules", "Arriere-plan anime style cyberpunk", CYAN),
    ("Memoire",    "Historique sauvegarde en localStorage", GOLD),
    ("Son",        "Notification audio subtile via Web Audio API", GREEN),
    ("Popup",      "Message de bienvenue personnalise au demarrage", ORANGE),
]
uw = (W-54) / 3
for i, (title, desc, accent) in enumerate(ux):
    col = i % 3; row = i // 3
    x3 = 24 + col*(uw+5)
    y3 = y - 24 - row*74
    card(x3, y3-60, uw, 56, DCARD, accent)
    bar(x3, y3-60, 5, 56, accent)
    write(title, x3+12, y3-16, size=10, color=accent, bold=True)
    write_wrap(desc, x3+12, y3-32, uw-20, size=9, color=GRAY, leading=13)

# ── SECTION 5 : Technologies ──────────────────────────────────
y = H - 808
write("05  TECHNOLOGIES", 24, y, size=13, color=GREEN, bold=True)
bar(24, y-6, W-48, 2, GREEN)

techs = [
    ("Frontend",   "HTML + CSS + JavaScript", PURPLE),
    ("Animations", "GSAP (GreenSock)",        PINK),
    ("Backend",    "Python + FastAPI",         CYAN),
    ("IA Model",   "Groq — LLaMA 3.1 8B",    GOLD),
    ("Protocole",  "JSON + REST API",          GREEN),
    ("Memoire",    "localStorage",             ORANGE),
]
tw = (W-54) / 3
for i, (cat, tech, accent) in enumerate(techs):
    col = i % 3; row = i // 3
    x4 = 24 + col*(tw+5)
    y4 = y - 24 - row*52
    card(x4, y4-42, tw, 38, DCARD, accent)
    bar(x4, y4-42, 5, 38, accent)
    write(cat,  x4+12, y4-12, size=9, color=accent, bold=True)
    write(tech, x4+12, y4-28, size=9, color=WHITE)

# ── FOOTER ────────────────────────────────────────────────────
bar(24, 20, W-48, 1, PURPLE)
write("AURA AI  |  Aura Store  |  2025 - 2026  |  FastAPI . Groq LLaMA 3.1 . JavaScript",
      W/2, 8, size=8, color=GRAY, align="center")

c.save()
print("PDF genere : " + OUT)
