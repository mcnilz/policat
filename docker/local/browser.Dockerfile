FROM node:22-alpine
RUN apk add --no-cache chromium && npm install --prefix /test playwright-core@1.56.1 --ignore-scripts
WORKDIR /test
CMD ["node", "browser.cjs"]
