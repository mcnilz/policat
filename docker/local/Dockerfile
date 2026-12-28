FROM composer:2 AS composer
FROM mlocati/php-extension-installer:2 AS extensions
FROM php:8.5-fpm-alpine AS runtime
COPY --from=extensions /usr/bin/install-php-extensions /usr/local/bin/
RUN install-php-extensions pdo_mysql intl memcached gd zip
COPY --from=composer /usr/bin/composer /usr/local/bin/
RUN echo 'access.log = /dev/null' >> /usr/local/etc/php-fpm.d/zz-docker.conf
COPY docker/local/ready.php docker/local/smoke.php docker/local/routes.php /probe/
FROM runtime
ARG POLICAT_OTLP=0
RUN if [ "$POLICAT_OTLP" = 1 ]; then install-php-extensions protobuf-5.37.1; fi
RUN if [ "$POLICAT_OTLP" = 1 ]; then install-php-extensions opentelemetry-1.5.0; fi
WORKDIR /app
COPY composer.json composer.lock ./
COPY docker/local/audit.php /probe/
RUN composer validate --no-check-publish \
    && composer install --no-interaction --no-plugins --no-scripts \
    && composer check-platform-reqs \
    && php /probe/audit.php
COPY apps apps
COPY plugins plugins
COPY lib lib
COPY config config
COPY symfony .
COPY web/frontend.php web/widget.php web/
COPY docker/local/configure.php docker/local/init.php docker/local/demo.php /probe/
COPY data/fixtures/001_roles.yml data/fixtures/002_language.yml data/fixtures/fixtures.yml data/fixtures/
COPY data/demo/garden.yml data/demo/
RUN mkdir -p cache log data/session web/images/action && chown -R www-data:www-data cache log data config web/images/action
USER www-data
CMD ["sh", "-ec", "php /probe/configure.php && exec php-fpm"]
