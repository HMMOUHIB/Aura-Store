#!/bin/sh
# Starts the assistant service when a Groq key is set, then Apache in the foreground.
# Without the service, the chat answers from the store's own data (api/assistant.php).
set -e

if [ -n "$GROQ_API_KEY" ]; then
  /opt/assistant/bin/uvicorn main:app --app-dir /var/www/html/chatbot/backend \
    --host 127.0.0.1 --port 8000 --log-level warning &
fi

exec apache2-foreground
