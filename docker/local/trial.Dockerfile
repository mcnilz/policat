FROM policat-trial-base
WORKDIR /app
COPY docker/local/trial.json composer.json
RUN php -v && php -m && composer --version && composer update --no-interaction --no-plugins --no-scripts && composer check-platform-reqs && composer audit
COPY apps apps
COPY config config
COPY plugins plugins
COPY lib lib
COPY web/frontend.php web/widget.php web/
COPY symfony .
RUN for file in app.yml databases.yml factories.yml settings.yml properties.ini; do cp config/$file.dist config/$file; done
