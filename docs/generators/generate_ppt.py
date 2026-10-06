from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN

# ── Palette Aura Store ─────────────────────────────────────────
BG        = RGBColor(0x06, 0x06, 0x10)
PURPLE    = RGBColor(0x7A, 0x2C, 0xFF)
PINK      = RGBColor(0xFF, 0x2B, 0xE3)
CYAN      = RGBColor(0x00, 0xD4, 0xFF)
WHITE     = RGBColor(0xFF, 0xFF, 0xFF)
GRAY      = RGBColor(0xAA, 0xAA, 0xCC)
DARK_CARD = RGBColor(0x10, 0x10, 0x22)
GOLD      = RGBColor(0xFF, 0xD7, 0x00)
GREEN     = RGBColor(0x00, 0xFF, 0x88)
ORANGE    = RGBColor(0xFF, 0x88, 0x00)

W = Inches(13.33)
H = Inches(7.5)

prs = Presentation()
prs.slide_width  = W
prs.slide_height = H
blank = prs.slide_layouts[6]

# ── Helpers ────────────────────────────────────────────────────
def bg(slide, c=BG):
    slide.background.fill.solid()
    slide.background.fill.fore_color.rgb = c

def rect(slide, x, y, w, h, fill, border=None, bw=1.2):
    s = slide.shapes.add_shape(1, x, y, w, h)
    s.fill.solid(); s.fill.fore_color.rgb = fill
    if border: s.line.color.rgb = border; s.line.width = Pt(bw)
    else: s.line.fill.background()
    return s

def oval(slide, x, y, w, h, fill):
    s = slide.shapes.add_shape(9, x, y, w, h)
    s.fill.solid(); s.fill.fore_color.rgb = fill
    s.line.fill.background(); return s

def txt(slide, text, x, y, w, h, size=13, bold=False, color=WHITE,
        align=PP_ALIGN.LEFT, italic=False, font="Segoe UI"):
    tb = slide.shapes.add_textbox(x, y, w, h)
    tf = tb.text_frame; tf.word_wrap = True
    p  = tf.paragraphs[0]; p.alignment = align
    r  = p.add_run(); r.text = text
    r.font.size = Pt(size); r.font.bold = bold
    r.font.italic = italic; r.font.color.rgb = color; r.font.name = font

def bar_top(slide, c): rect(slide, 0, 0, W, Inches(0.09), c)
def bar_bot(slide, c): rect(slide, 0, H-Inches(0.09), W, Inches(0.09), c)
def line(slide, x, y, w, c, h=Inches(0.04)): rect(slide, x, y, w, h, c)

def card(slide, x, y, w, h, fill=DARK_CARD, border=PURPLE):
    return rect(slide, x, y, w, h, fill, border, 1.2)

def num_badge(slide, n, x, y, c):
    txt(slide, n, x, y, Inches(0.6), Inches(0.4), size=10, bold=True, color=c)

def slide_header(slide, num, title, accent):
    bar_top(slide, accent); bar_bot(slide, PINK)
    num_badge(slide, num, Inches(0.35), Inches(0.22), accent)
    txt(slide, title, Inches(0.5), Inches(0.42), Inches(12), Inches(0.75),
        size=33, bold=True, color=WHITE, font="Segoe UI Black")
    line(slide, Inches(0.5), Inches(1.12), Inches(5.5), accent)

# ══════════════════════════════════════════════════════════════
#  SLIDE 1 — COUVERTURE
# ══════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank); bg(s)
rect(s, 0, 0, Inches(0.13), H, PURPLE)
rect(s, 0, H-Inches(0.13), W, Inches(0.13), PINK)

for i in range(7):
    r = Inches(4.2 - i*0.4)
    oval(s, W-Inches(4)-r/2, Inches(1.8)-r/2, r, r, RGBColor(max(0,0x7A-i*8), 0x10, max(0,0xFF-i*8)))
oval(s, W-Inches(5.3), Inches(0.2), Inches(2.5), Inches(2.5), PINK)

txt(s, "✨  PROJET E-COMMERCE  ·  INTELLIGENCE ARTIFICIELLE",
    Inches(0.5), Inches(1.3), Inches(8), Inches(0.5),
    size=12, color=CYAN, bold=False)
txt(s, "AURA AI", Inches(0.5), Inches(1.85), Inches(9), Inches(1.5),
    size=72, bold=True, color=WHITE, font="Segoe UI Black")
txt(s, "CHATBOT", Inches(0.5), Inches(3.0), Inches(9), Inches(1.0),
    size=55, bold=True, color=PINK, font="Segoe UI Black")

line(s, Inches(0.5), Inches(3.95), Inches(5.5), PURPLE)

txt(s, "Un assistant conversationnel intelligent intégré à Aura Store\npour conseiller, guider et enchanter chaque client.",
    Inches(0.5), Inches(4.08), Inches(8), Inches(1.0), size=15, color=GRAY)

txt(s, "2025 — 2026   |   FastAPI  ·  Groq LLaMA 3.1  ·  JavaScript  ·  GSAP",
    Inches(0.5), H-Inches(0.6), Inches(11), Inches(0.38), size=11, color=GRAY)

# ══════════════════════════════════════════════════════════════
#  SLIDE 2 — QU'EST-CE QUE LE CHATBOT ?
# ══════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank); bg(s)
slide_header(s, "01", "QU'EST-CE QUE AURA AI ?", PURPLE)

oval(s, Inches(8.9), Inches(0.85), Inches(3.9), Inches(3.9), RGBColor(0x12,0x08,0x30))
txt(s, "💬", Inches(9.5), Inches(1.4), Inches(2.8), Inches(2.5), size=80, align=PP_ALIGN.CENTER)

items = [
    ("🤖  Assistant Intelligent",
     "Propulsé par LLaMA 3.1 via Groq — une IA ultra-rapide qui répond de manière naturelle et fluide.", PURPLE),
    ("👗  Conseiller Mode",
     "Recommande des tenues, accessoires et looks adaptés à l'occasion, la saison ou le style voulu.", PINK),
    ("📦  Support Client",
     "Suivi de commandes, gestion du panier, wishlist et accès aux promotions en temps réel.", CYAN),
    ("⚡  Double Rôle",
     "Mode Utilisateur pour les clients (style & achats), Mode Admin pour la gestion du store (analytics).", GOLD),
]

for i, (title, body, accent) in enumerate(items):
    y = Inches(1.35 + i * 1.3)
    card(s, Inches(0.5), y, Inches(8.1), Inches(1.18), DARK_CARD, accent)
    rect(s, Inches(0.5), y, Inches(0.07), Inches(1.18), accent)
    txt(s, title, Inches(0.75), y+Inches(0.1), Inches(7.5), Inches(0.4), size=13, bold=True, color=accent)
    txt(s, body,  Inches(0.75), y+Inches(0.5), Inches(7.5), Inches(0.6), size=11, color=GRAY)

# ══════════════════════════════════════════════════════════════
#  SLIDE 3 — TECHNOLOGIES
# ══════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank); bg(s)
slide_header(s, "02", "TECHNOLOGIES UTILISÉES", CYAN)

techs = [
    ("🖥️", "HTML + CSS + JS",   "COUCHE",     "Frontend",  "Interface du chatbot affichée dans le navigateur", PURPLE),
    ("🎬", "GSAP",              "COUCHE",     "Animation", "Ouverture fluide, particules animées, typewriter", PINK),
    ("📝", "marked.js",         "COUCHE",     "Markdown",  "Affiche les réponses du bot en texte formaté",     CYAN),
    ("🐍", "Python + FastAPI",  "COUCHE",     "Backend",   "Reçoit les messages et appelle l'IA Groq",         GOLD),
    ("🤖", "Groq — LLaMA 3.1", "COUCHE",     "IA Model",  "Génère les réponses intelligentes en < 1 seconde", GREEN),
    ("📡", "JSON + REST API",   "COUCHE",     "Protocole", "Communication entre le frontend et le backend",    ORANGE),
]

for i, (icon, tech, _, cat, desc, accent) in enumerate(techs):
    col = i % 3; row = i // 3
    x = Inches(0.38 + col * 4.32)
    y = Inches(1.38 + row * 2.62)
    w, h = Inches(3.95), Inches(2.38)
    card(s, x, y, w, h, DARK_CARD, accent)
    rect(s, x, y, w, Inches(0.07), accent)
    txt(s, icon,  x+Inches(0.2), y+Inches(0.15), Inches(0.9), Inches(0.65), size=26)
    txt(s, tech,  x+Inches(0.2), y+Inches(0.7),  w-Inches(0.35), Inches(0.42), size=13, bold=True, color=WHITE)
    txt(s, cat,   x+Inches(0.2), y+Inches(1.1),  w-Inches(0.35), Inches(0.3),  size=10, bold=True, color=accent)
    txt(s, desc,  x+Inches(0.2), y+Inches(1.42), w-Inches(0.35), Inches(0.82), size=11, color=GRAY)

# ══════════════════════════════════════════════════════════════
#  SLIDE 4 — ARCHITECTURE
# ══════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank); bg(s)
slide_header(s, "03", "ARCHITECTURE DU SYSTÈME", PINK)

boxes = [
    (Inches(0.3),  "🌐", "NAVIGATEUR",       "chatbot.html\nchatbot.js",          "port 80 — XAMPP",   PURPLE),
    (Inches(3.6),  "⚙️", "BACKEND FASTAPI",  "main.py\nPython + Uvicorn",         "port 8000",         PINK),
    (Inches(6.9),  "🤖", "GROQ CLOUD",       "LLaMA 3.1 8B\nInstant Model",       "Internet — API",    CYAN),
    (Inches(10.2), "👤", "UTILISATEUR",      "Client ou Admin\nrôle via PHP",     "Session active",    GOLD),
]

bw, bh = Inches(3.0), Inches(3.2)
for i, (x, icon, title, line1, line2, accent) in enumerate(boxes):
    y = Inches(1.5)
    card(s, x, y, bw, bh, DARK_CARD, accent)
    rect(s, x, y, bw, Inches(0.07), accent)
    txt(s, icon,  x+Inches(0.15), y+Inches(0.15), bw, Inches(0.7), size=30)
    txt(s, title, x+Inches(0.15), y+Inches(0.82), bw-Inches(0.25), Inches(0.45), size=12, bold=True, color=WHITE)
    txt(s, line1, x+Inches(0.15), y+Inches(1.28), bw-Inches(0.25), Inches(0.9),  size=11, color=GRAY)
    txt(s, line2, x+Inches(0.15), y+Inches(2.2),  bw-Inches(0.25), Inches(0.4),  size=10, color=accent, bold=True)
    if i < 3:
        ax = x + bw + Inches(0.05)
        txt(s, "→", ax, y+bh/2-Inches(0.22), Inches(0.5), Inches(0.44),
            size=24, bold=True, color=accent, align=PP_ALIGN.CENTER)

arrows = [
    (Inches(3.3),  "POST /chat (JSON)", PURPLE),
    (Inches(6.6),  "Prompt LLM", PINK),
    (Inches(9.9),  "PHP Session", GOLD),
]
for ax, label, c in arrows:
    txt(s, label, ax, Inches(1.26), Inches(3.1), Inches(0.35), size=10, color=c, bold=True, align=PP_ALIGN.CENTER)

txt(s, "💡  XAMPP sert le frontend (port 80)   ·   Uvicorn sert le backend (port 8000)   ·   Groq est dans le cloud",
    Inches(0.5), Inches(6.48), Inches(12.3), Inches(0.45),
    size=11, color=GRAY, italic=True, align=PP_ALIGN.CENTER)

# ══════════════════════════════════════════════════════════════
#  SLIDE 5 — ÉTAPES DE FONCTIONNEMENT
# ══════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank); bg(s)
slide_header(s, "04", "ÉTAPES DE FONCTIONNEMENT", GOLD)

steps = [
    ("01", "Ouverture du Chat",
     "Clic sur l'icône flottante AURA → popup de bienvenue avec animation typewriter + chargement de l'historique localStorage.", PURPLE),
    ("02", "Saisie du Message",
     "L'utilisateur tape sa question. Appui sur Entrée ou clic sur Envoyer → message affiché instantanément dans la fenêtre.", PINK),
    ("03", "Requête au Backend",
     "JavaScript envoie POST /chat avec le message, le nom, l'email et le rôle. Une animation \"...\" indique que l'IA réfléchit.", CYAN),
    ("04", "Construction du Prompt",
     "FastAPI sélectionne le prompt système selon le rôle (User = conseiller mode / Admin = analyste) et injecte le contexte.", GOLD),
    ("05", "Appel à l'IA Groq",
     "Le backend envoie le prompt à LLaMA 3.1 8B via l'API Groq. La réponse est générée et retournée en moins d'une seconde.", GREEN),
    ("06", "Affichage de la Réponse",
     "Les points disparaissent. La réponse s'affiche mot par mot (typewriter). Les chips de réponse rapide apparaissent + son.", ORANGE),
    ("07", "Sauvegarde & Chips",
     "La conversation est sauvegardée dans localStorage. Les quick reply chips s'adaptent selon les mots-clés détectés.", PURPLE),
]

cols = 2
for i, (num, title, desc, accent) in enumerate(steps):
    if i == 6:
        # last one centered at bottom
        x = Inches(3.3); y = Inches(6.0)
        w, h = Inches(6.6), Inches(1.18)
    else:
        col = i % cols; row = i // cols
        x = Inches(0.38 + col * 6.5)
        y = Inches(1.38 + row * 1.55)
        w, h = Inches(6.15), Inches(1.35)

    card(s, x, y, w, h, DARK_CARD, accent)
    rect(s, x, y, Inches(0.6), h, accent)
    txt(s, num, x+Inches(0.1), y+(h-Inches(0.45))/2, Inches(0.45), Inches(0.45),
        size=13, bold=True, color=BG, align=PP_ALIGN.CENTER)
    txt(s, title, x+Inches(0.75), y+Inches(0.1), w-Inches(0.9), Inches(0.42), size=12, bold=True, color=WHITE)
    txt(s, desc,  x+Inches(0.75), y+Inches(0.52), w-Inches(0.9), h-Inches(0.55), size=10, color=GRAY)

# ══════════════════════════════════════════════════════════════
#  SLIDE 6 — DEUX RÔLES / DEUX PERSONNALITÉS
# ══════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank); bg(s)
slide_header(s, "05", "DEUX RÔLES — DEUX PERSONNALITÉS", PINK)

# User card
cx = Inches(0.5); cy = Inches(1.35); cw = Inches(6.1); ch = Inches(5.4)
card(s, cx, cy, cw, ch, DARK_CARD, PURPLE)
rect(s, cx, cy, cw, Inches(0.08), PURPLE)
txt(s, "👤  MODE UTILISATEUR", cx+Inches(0.2), cy+Inches(0.15), cw-Inches(0.3), Inches(0.5),
    size=16, bold=True, color=PURPLE)
line(s, cx+Inches(0.2), cy+Inches(0.65), cw-Inches(0.4), PURPLE, h=Inches(0.03))

user_rows = [
    ("🎭  Personnalité", "Conseillère mode élégante, chaleureuse et aspirationnelle"),
    ("👗  Sujets",        "Tenues, accessoires, commandes, promotions, tailles"),
    ("💬  Ton",           "Chic, premium — jamais générique ni robotique"),
    ("✨  Emojis",        "✨ 👗 👠 💫 🌟 👜"),
    ("⚡  Chips",         "👗 Idées Tenues · 👠 Accessoires · 💫 Tendances"),
    ("🔌  Activation",    "Rôle = 'user' — injecté depuis la session PHP"),
]
for i, (k, v) in enumerate(user_rows):
    y2 = cy+Inches(0.82+i*0.73)
    txt(s, k, cx+Inches(0.25), y2, Inches(1.9), Inches(0.5), size=11, bold=True, color=CYAN)
    txt(s, v, cx+Inches(2.15), y2, Inches(3.7), Inches(0.5), size=11, color=GRAY)

# Admin card
ax2 = Inches(6.9); card(s, ax2, cy, cw, ch, DARK_CARD, PINK)
rect(s, ax2, cy, cw, Inches(0.08), PINK)
txt(s, "🛡️  MODE ADMIN", ax2+Inches(0.2), cy+Inches(0.15), cw-Inches(0.3), Inches(0.5),
    size=16, bold=True, color=PINK)
line(s, ax2+Inches(0.2), cy+Inches(0.65), cw-Inches(0.4), PINK, h=Inches(0.03))

admin_rows = [
    ("🎭  Personnalité", "Analyste pro, data-driven, concis et structuré"),
    ("📊  Sujets",       "KPIs, ventes, stocks, utilisateurs, revenus"),
    ("💬  Ton",          "Professionnel, analytique — chiffres mis en avant"),
    ("📈  Emojis",       "📈 📉 ⚠️ ✅ 📦 👥"),
    ("⚡  Chips",        "📈 Stats Ventes · ⚠️ Stock Bas · 👥 Users"),
    ("🔌  Activation",  "Rôle = 'admin' — injecté depuis la session PHP"),
]
for i, (k, v) in enumerate(admin_rows):
    y2 = cy+Inches(0.82+i*0.73)
    txt(s, k, ax2+Inches(0.25), y2, Inches(1.9), Inches(0.5), size=11, bold=True, color=CYAN)
    txt(s, v, ax2+Inches(2.15), y2, Inches(3.7), Inches(0.5), size=11, color=GRAY)

# ══════════════════════════════════════════════════════════════
#  SLIDE 7 — FONCTIONNALITÉS CLÉS
# ══════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank); bg(s)
slide_header(s, "06", "FONCTIONNALITÉS CLÉS", CYAN)

feats = [
    ("💾", "Historique Persistant",   "Conversation sauvegardée en localStorage — rechargée à chaque visite sans perte.", PURPLE),
    ("✍️", "Animation Typewriter",    "Les réponses du bot s'affichent mot par mot pour une expérience premium et immersive.", PINK),
    ("⚡", "Quick Reply Chips",        "Boutons contextuels générés dynamiquement selon les mots-clés du message utilisateur.", CYAN),
    ("🎭", "IA Multi-Rôles",          "Personnalité et sujets différents selon que l'utilisateur est client ou administrateur.", GOLD),
    ("✨", "Particules Animées",       "Canvas HTML5 avec 65 particules flottantes animées — cohérent avec le design du site.", GREEN),
    ("🔊", "Son de Notification",     "Feedback audio subtil à chaque réponse via Web Audio API — zéro dépendance externe.", ORANGE),
    ("📝", "Support Markdown",         "Le bot peut répondre avec du texte en gras, listes, liens — rendu par marked.js.", PURPLE),
    ("🌐", "Intégration PHP",          "Nom, email et rôle injectés automatiquement depuis la session PHP du site Aura Store.", PINK),
]

for i, (icon, title, desc, accent) in enumerate(feats):
    col = i % 4; row = i // 4
    x = Inches(0.35 + col * 3.25)
    y = Inches(1.38 + row * 2.72)
    w, h = Inches(3.05), Inches(2.5)
    card(s, x, y, w, h, DARK_CARD, accent)
    rect(s, x, y, w, Inches(0.07), accent)
    txt(s, icon,  x+Inches(0.18), y+Inches(0.15), Inches(0.8), Inches(0.65), size=24)
    txt(s, title, x+Inches(0.18), y+Inches(0.72), w-Inches(0.28), Inches(0.45), size=12, bold=True, color=WHITE)
    txt(s, desc,  x+Inches(0.18), y+Inches(1.18), w-Inches(0.28), Inches(1.2),  size=10, color=GRAY)

# ══════════════════════════════════════════════════════════════
#  SLIDE 8 — PRÉREQUIS & DÉMARRAGE
# ══════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank); bg(s)
slide_header(s, "07", "PRÉREQUIS & DÉMARRAGE", GREEN)

# Terminal block
card(s, Inches(0.4), Inches(1.35), Inches(7.8), Inches(5.2), RGBColor(0x00,0x00,0x00), GREEN)
rect(s, Inches(0.4), Inches(1.35), Inches(7.8), Inches(0.42), RGBColor(0x1A,0x1A,0x2E))
txt(s, "●  ●  ●   Terminal — PowerShell", Inches(0.6), Inches(1.37), Inches(7.5), Inches(0.37),
    size=10, color=GRAY)

code = [
    ("# Étape 1 — Installer les dépendances Python",      GRAY,  "Courier New"),
    ("pip install fastapi uvicorn groq pydantic",          GREEN, "Courier New"),
    ("",                                                   WHITE, "Courier New"),
    ("# Étape 2 — Aller dans le dossier backend",         GRAY,  "Courier New"),
    ("cd c:\\xampp\\htdocs\\aura_store\\chatbot\\backend", CYAN,  "Courier New"),
    ("",                                                   WHITE, "Courier New"),
    ("# Étape 3 — Lancer le serveur IA",                  GRAY,  "Courier New"),
    ("python -m uvicorn main:app --reload --port 8000",   PINK,  "Courier New"),
    ("",                                                   WHITE, "Courier New"),
    ("# Étape 4 — Ouvrir le site dans Chrome",            GRAY,  "Courier New"),
    ("http://localhost/aura_store",                        GOLD,  "Courier New"),
    ("# → Icône chatbot en bas à droite ✨",              GREEN, "Courier New"),
]
for i, (l, c, f) in enumerate(code):
    txt(s, l, Inches(0.62), Inches(1.86 + i * 0.29), Inches(7.5), Inches(0.28),
        size=10.5, color=c, font=f)

# Health check
card(s, Inches(0.4), Inches(6.62), Inches(7.8), Inches(0.58), RGBColor(0x02,0x14,0x0a), GREEN)
txt(s, "⚡  Test :  GET http://localhost:8000/health  →  { \"status\": \"online\", \"version\": \"2.0\" }",
    Inches(0.6), Inches(6.72), Inches(7.5), Inches(0.38),
    size=10, color=GREEN, bold=True, font="Courier New")

# Prereqs panel
prereqs = [
    ("✅", "Python 3.10+",         "Langage du backend",       GREEN),
    ("✅", "XAMPP (Apache)",       "Sert le site web (port 80)", GREEN),
    ("✅", "Clé API Groq",         "Gratuit sur console.groq.com", GREEN),
    ("✅", "pip",                  "Gestionnaire de paquets Python", GREEN),
    ("✅", "Navigateur moderne",   "Chrome, Firefox, Edge", GREEN),
    ("✅", "Internet actif",       "Pour appeler l'API Groq", GREEN),
]
card(s, Inches(8.4), Inches(1.35), Inches(4.55), Inches(5.85), DARK_CARD, PURPLE)
txt(s, "📋  PRÉREQUIS", Inches(8.6), Inches(1.5), Inches(4.2), Inches(0.48),
    size=15, bold=True, color=WHITE)
line(s, Inches(8.6), Inches(1.97), Inches(4.0), PURPLE, h=Inches(0.03))

for i, (ck, name, detail, _) in enumerate(prereqs):
    y2 = Inches(2.1 + i * 0.8)
    txt(s, ck,     Inches(8.62), y2,              Inches(0.45), Inches(0.55), size=14, color=GREEN)
    txt(s, name,   Inches(9.1),  y2,              Inches(3.7),  Inches(0.38), size=12, bold=True, color=WHITE)
    txt(s, detail, Inches(9.1),  y2+Inches(0.36), Inches(3.7),  Inches(0.35), size=10, color=GRAY)

# ══════════════════════════════════════════════════════════════
#  SLIDE 9 — MERCI
# ══════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank); bg(s)
rect(s, 0, 0, Inches(0.13), H, PURPLE)
rect(s, W-Inches(0.13), 0, Inches(0.13), H, PINK)
rect(s, 0, 0, W, Inches(0.09), PURPLE)
rect(s, 0, H-Inches(0.09), W, Inches(0.09), PINK)

for i in range(6):
    r = Inches(4.5 - i*0.55)
    oc = max(0, 0x7A - i*10)
    oval(s, W/2 - r/2, H/2 - r/2, r, r, RGBColor(oc, 0x08, oc))

txt(s, "MERCI !", Inches(1), Inches(1.6), Inches(11.33), Inches(2.0),
    size=88, bold=True, color=WHITE, align=PP_ALIGN.CENTER, font="Segoe UI Black")

txt(s, "AURA AI  —  Fashion Intelligence", Inches(1), Inches(3.55), Inches(11.33), Inches(0.7),
    size=26, color=PINK, align=PP_ALIGN.CENTER, bold=True)

line(s, Inches(4.2), Inches(4.28), Inches(5.0), CYAN)

txt(s, "✨  Un chatbot intelligent  ·  Une expérience premium  ·  La mode réinventée",
    Inches(1), Inches(4.45), Inches(11.33), Inches(0.55),
    size=14, color=GRAY, italic=True, align=PP_ALIGN.CENTER)

txt(s, "Des questions ?", Inches(1), Inches(5.3), Inches(11.33), Inches(0.65),
    size=26, bold=True, color=CYAN, align=PP_ALIGN.CENTER)

txt(s, "Aura Store  |  2025 — 2026",
    Inches(1), H-Inches(0.62), Inches(11.33), Inches(0.38),
    size=11, color=GRAY, align=PP_ALIGN.CENTER)

# ── Enregistrement ─────────────────────────────────────────────
out = r"c:\xampp\htdocs\aura_store\AURA_Chatbot_Presentation.pptx"
prs.save(out)
print("\nPresentation generee avec succes !")
print("Fichier : " + out)
print("Slides  : 9 diapositives")
