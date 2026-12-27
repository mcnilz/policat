FROM node:12.22.12-bullseye@sha256:39a3111124caad4e785552f3dcb387caa1cd6749510530f289f107475be96b67 AS build
WORKDIR /app
COPY package*.json ./
# Supply both non-registry packages and the editor plugins from verified archives.
RUN node -e "for (const name of ['package','package-lock']) { const p = require('./'+name+'.json'); const deps = p.devDependencies || p.dependencies; delete deps['jquery-1.10']; delete deps['markItUp!']; require('fs').writeFileSync(name+'.json', JSON.stringify(p)) }" \
 && npm ci --ignore-scripts
COPY docker/local/inputs.txt ./
RUN sed -i 's/\r$//' inputs.txt && while read -r hash dest path; do \
      curl -fsSL "https://codeload.github.com/$path" -o archive && echo "$hash  archive" | sha256sum -c - && \
      mkdir -p "node_modules/$dest" && tar xzf archive --strip-components=1 -C "node_modules/$dest" || exit 1; \
    done < inputs.txt
RUN curl -fsSL https://github.com/sass/dart-sass/releases/download/1.93.3/dart-sass-1.93.3-linux-x64.tar.gz -o sass.tar.gz \
 && echo '61c1a37544c2886c346c70ddb77ded645e92e3d67e0bf4878b9ae3c27c82a84f  sass.tar.gz' | sha256sum -c - \
 && tar xzf sass.tar.gz -C /opt
ENV PATH="/opt/dart-sass:${PATH}"
COPY Gruntfile.js .
COPY web/css web/css
COPY web/js web/js
RUN --network=none npm run grunt && test -s web/js/dist/jquery-1.10.2.min.js && test -s web/js/dist/jquery-3.1.min.js && test -s web/js/dist/frontend.js && test -s web/js/dist/policat_widget.js
FROM scratch
COPY --from=build /app/web/js/dist /js/dist
COPY --from=build /app/web/css/dist /css/dist
