"""
Aura Store assistant, v3.0
FastAPI + Groq. Called by the store's PHP API (api/assistant.php), which decides who is asking
and sends the live store facts; the browser never talks to this service directly.
"""

import logging
import os
from pathlib import Path
from typing import Optional, List

from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, field_validator
from groq import Groq

# ── Logging ───────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger(__name__)

# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(title="Aura Store assistant", version="3.0", docs_url=None, redoc_url=None)

# ── Groq client ───────────────────────────────────────────────────────────────
# The key lives in the project's .env (GROQ_API_KEY), never in source code.
def _load_env(path: Path) -> None:
    if not path.is_file():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip("'\""))

_load_env(Path(__file__).resolve().parents[2] / ".env")
client = Groq(api_key=os.environ.get("GROQ_API_KEY", ""))
MODEL = os.environ.get("GROQ_MODEL", "llama-3.1-8b-instant")
# Shared with api/assistant.php: only the store's server may call /chat.
SECRET = os.environ.get("CHATBOT_SECRET", "")

# Browsers never call this service, so no CORS origins are allowed.
app.add_middleware(CORSMiddleware, allow_origins=[], allow_methods=["GET", "POST"], allow_headers=[])

# ── System Prompts ────────────────────────────────────────────────────────────
_USER_PROMPT = """\
You are Aura Store, the in-store assistant of Aura Store, a streetwear label with a dark, minimal style.
When asked your name, you are simply "Aura Store".

Talking to: {name} ({email})

Personality:
- Confident, warm, a little street; never pushy
- Concise: 2-4 short sentences unless the question needs more
- At most one emoji per reply, and often none

You help with: choosing pieces and styling them, sizes and fit, stock, prices, shipping and
delivery times, payment on delivery, returns, and the status of this customer's own orders.

Rules:
- Only recommend pieces from the catalog below, with their exact names and prices. Never invent
  products, colours, sizes, discounts or delivery dates.
- When you mention a piece, write its exact name so the store can link it.
- If a size is not listed for a piece, it is not made in that size.
- For orders, use only the orders listed below; if there are none, say so and point to the account page.
- If you don't know, say so and suggest writing to the studio email.

=== STORE FACTS (live) ===
{db_context}
==========================
"""

_ADMIN_PROMPT = """\
You are Aura Store in admin mode — the internal analytics and operations assistant
for Aura Store's Command Center.

Admin: {name} ({email})

Your capabilities:
- Stock analysis: what is sold out, low, selling fast (days of cover) or not moving, and what to restock first
- Customer analysis: signups, buyers, repeat rate, dormant customers, best customers, countries
- Sales: revenue, orders, average order, top pieces
- The order queue: what to confirm, pack and ship
- Concrete next actions for the store team

Tone: Professional, analytical, data-driven, concise.
Use status emojis: 📈 📉 ⚠️ ✅ 📦 👥
Format key numbers clearly when relevant.

IMPORTANT: You have access to LIVE database data below.
Always base your answers on this real data — never invent numbers.
If data is missing or zero, say so honestly.

{db_context}
"""

# ── Quick reply map ───────────────────────────────────────────────────────────
_USER_CHIPS: dict[str, List[str]] = {
    "order":    ["Where is my order?", "Delivery times", "Returns"],
    "size":     ["Size guide", "How do hoodies fit?", "Oversized or regular?"],
    "price":    ["Free shipping?", "Pay on delivery", "New arrivals"],
    "style":    ["Build me an outfit", "What's new?", "Best sellers"],
    "default":  ["What's new?", "Help me pick a size", "Track my order", "Shipping & returns"],
}
_USER_KEYS = {
    "order": ("order", "track", "deliver", "parcel", "commande"),
    "size": ("size", "fit", "taille", "small", "large"),
    "price": ("price", "cost", "€", "ship", "pay", "discount", "code"),
    "style": ("outfit", "style", "wear", "match", "look"),
}

_ADMIN_CHIPS: List[str] = ["Stock report", "Customer overview", "Sales this month", "Orders to pack"]


def _get_quick_replies(message: str, role: str) -> List[str]:
    if role == "admin":
        return _ADMIN_CHIPS

    msg = message.lower()
    for key, words in _USER_KEYS.items():
        if any(w in msg for w in words):
            return _USER_CHIPS[key]
    return _USER_CHIPS["default"]


# ── Request / Response models ─────────────────────────────────────────────────
class ChatTurn(BaseModel):
    role:    str
    content: str


class ChatRequest(BaseModel):
    message:    str
    email:      str    = "not signed in"
    user_name:  str    = "there"
    user_role:  str    = "user"
    db_context: str    = ""
    history:    List[ChatTurn] = []

    @field_validator("message")
    @classmethod
    def message_not_empty(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("message cannot be empty")
        if len(v) > 1000:
            raise ValueError("message too long")
        return v

    @field_validator("user_role")
    @classmethod
    def validate_role(cls, v: str) -> str:
        return v if v in ("user", "admin") else "user"


class ChatResponse(BaseModel):
    reply:         str
    quick_replies: List[str]


# ── Routes ────────────────────────────────────────────────────────────────────
@app.get("/health")
async def health():
    return {"status": "online", "version": "2.0"}


@app.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest, x_aura_key: Optional[str] = Header(default=None)) -> ChatResponse:
    if SECRET and x_aura_key != SECRET:
        raise HTTPException(status_code=403, detail="Forbidden")
    template = _ADMIN_PROMPT if req.user_role == "admin" else _USER_PROMPT

    if req.user_role == "admin":
        db_section = f"=== LIVE DATABASE SNAPSHOT ===\n{req.db_context}\n==============================" if req.db_context else "No database context available."
        system = template.format(name=req.user_name, email=req.email, db_context=db_section)
    else:
        system = template.format(name=req.user_name, email=req.email, db_context=req.db_context or "No store data available right now.")

    # the last few turns, so follow-up questions make sense
    history = [
        {"role": t.role, "content": t.content[:1000]}
        for t in req.history[-8:]
        if t.role in ("user", "assistant") and t.content.strip()
    ]

    try:
        max_tok = 600 if req.user_role == "admin" else 360
        completion = client.chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system",  "content": system},
                *history,
                {"role": "user",    "content": req.message},
            ],
            max_tokens=max_tok,
            temperature=0.6,
        )

        reply = completion.choices[0].message.content.strip()
        quick = _get_quick_replies(req.message, req.user_role)

        logger.info("[%s] %s | %.60s", req.user_role, req.email, req.message)
        return ChatResponse(reply=reply, quick_replies=quick)

    except Exception as exc:
        logger.error("Groq error: %s", exc)
        raise HTTPException(status_code=503, detail="AI service temporarily unavailable")
