FROM php:8.5-fpm-alpine AS spx
RUN apk add --no-cache $PHPIZE_DEPS zlib-dev linux-headers \
    && curl -fsSL https://codeload.github.com/NoiseByNorthwest/php-spx/tar.gz/v0.4.22 -o /tmp/spx.tar.gz \
    && echo '6f89addd100d3d71168c094612eb8e1c06fd8062da6ee4d9df5b31bdfc4de160  /tmp/spx.tar.gz' | sha256sum -c - \
    && tar -xzf /tmp/spx.tar.gz -C /tmp \
    && cd /tmp/php-spx-0.4.22 && phpize && ./configure && make -j2 \
    && php -d extension=$PWD/modules/spx.so --ri spx && cp modules/spx.so /spx.so
FROM scratch
COPY --from=spx /spx.so /
