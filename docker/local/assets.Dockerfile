FROM node:24-bookworm@sha256:94e2ee3f505eff24c7ce2b866a6df9285f9652c42c9beefd1070ec3effc13e1f AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --ignore-scripts
RUN curl -fsSL https://github.com/sass/dart-sass/releases/download/1.93.3/dart-sass-1.93.3-linux-x64.tar.gz -o sass.tar.gz \
 && echo '61c1a37544c2886c346c70ddb77ded645e92e3d67e0bf4878b9ae3c27c82a84f  sass.tar.gz' | sha256sum -c - \
 && tar xzf sass.tar.gz -C /opt
ENV PATH="/opt/dart-sass:${PATH}"
COPY docker/local/assets.mjs docker/local/
COPY web/css web/css
COPY web/js web/js
RUN --network=none npm run build && test -s web/js/dist/jquery-widget.min.js && test -s web/js/dist/jquery-dashboard.min.js && test -s web/js/dist/frontend.js && test -s web/js/dist/policat_widget.js
FROM scratch
COPY --from=build /app/web/js/dist /js/dist
COPY --from=build /app/web/css/dist /css/dist
