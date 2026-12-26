FROM node:12.22.12-bullseye@sha256:39a3111124caad4e785552f3dcb387caa1cd6749510530f289f107475be96b67 AS build
WORKDIR /app
COPY package*.json ./
# Supply the two non-registry packages and the napa inputs separately.
RUN node -e "for (const name of ['package','package-lock']) { const p = require('./'+name+'.json'); const deps = p.devDependencies || p.dependencies; delete deps['jquery-1.10']; delete deps['markItUp!']; require('fs').writeFileSync(name+'.json', JSON.stringify(p)) }" \
 && npm ci --ignore-scripts
COPY docker/local/inputs.txt ./
RUN sed -i 's/\r$//' inputs.txt && while read -r hash dest path; do \
      curl -fsSL "https://codeload.github.com/$path" -o archive && echo "$hash  archive" | sha256sum -c - && \
      mkdir -p "node_modules/$dest" && tar xzf archive --strip-components=1 -C "node_modules/$dest" || exit 1; \
    done < inputs.txt
ENV SASS_BINARY_PATH=/app/binding.node
RUN curl -fsSL https://github.com/sass/node-sass/releases/download/v4.12.0/linux-x64-72_binding.node -o binding.node \
 && echo '1a9f12a925a6d14d9d49d67f3e2f8c3500c0b45fb3fdc1bbc1b5bb0b5eaa4bf9  binding.node' | sha256sum -c -
COPY Gruntfile.js .
COPY web/css web/css
COPY web/js web/js
RUN --network=none npm run grunt && test -s web/js/dist/jquery-1.10.2.min.js && test -s web/js/dist/jquery-3.1.min.js && test -s web/js/dist/frontend.js && test -s web/js/dist/policat_widget.js
FROM scratch
COPY --from=build /app/web/js/dist /js/dist
COPY --from=build /app/web/css/dist /css/dist
