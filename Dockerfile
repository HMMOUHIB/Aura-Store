# Aura Store in one container, as deployed on Render:
# Apache + PHP serve the built React app (dist/) and the JSON API (api/),
# and the assistant service (FastAPI + Groq) runs next to them on 127.0.0.1:8000.
FROM php:8.2-apache

RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 python3-venv \
 && rm -rf /var/lib/apt/lists/* \
 && docker-php-ext-install pdo_mysql opcache \
 && a2enmod rewrite headers deflate

# the assistant's Python dependencies, in their own virtualenv
COPY chatbot/backend/requirements.txt /tmp/assistant-requirements.txt
RUN python3 -m venv /opt/assistant \
 && /opt/assistant/bin/pip install --no-cache-dir -r /tmp/assistant-requirements.txt

COPY docker/apache-site.conf /etc/apache2/sites-available/000-default.conf
COPY docker/apache-prefork.conf /etc/apache2/mods-available/mpm_prefork.conf
COPY docker/php.ini /usr/local/etc/php/conf.d/aura.ini
COPY docker/https-proxy.php /usr/local/etc/php/https-proxy.php
COPY docker/start.sh /usr/local/bin/aura-start

COPY . /var/www/html

# Render sends traffic to $PORT; uploads/ is the only folder PHP writes to
RUN rm -rf /var/www/html/docker /var/www/html/Dockerfile \
 && sed -i 's/\r$//' /usr/local/bin/aura-start && chmod +x /usr/local/bin/aura-start \
 && echo 'Listen ${PORT}' > /etc/apache2/ports.conf \
 && echo 'ServerName localhost' > /etc/apache2/conf-enabled/servername.conf \
 && mkdir -p /var/www/html/uploads/products \
 && chown -R www-data:www-data /var/www/html/uploads

ENV PORT=10000
EXPOSE 10000
CMD ["aura-start"]
