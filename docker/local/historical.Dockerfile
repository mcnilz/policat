FROM composer:2 AS composer
FROM webvariants/php:7.2-fpm-alpine
COPY --from=composer /usr/bin/composer /usr/local/bin/composer2
WORKDIR /trial
COPY composer.json composer.lock ./
RUN php -v && php -m && php /usr/local/bin/composer2 --version
RUN php /usr/local/bin/composer2 audit --locked
RUN php /usr/local/bin/composer2 install --no-interaction --no-scripts --no-plugins
