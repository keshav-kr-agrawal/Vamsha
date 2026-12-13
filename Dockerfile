# Vamsha: zero-dependency Node server (site + app + API). Lyzr keys come from the environment, never the image.
FROM node:22-alpine
WORKDIR /app
COPY package.json server.mjs ./
COPY core ./core
COPY web ./web
COPY bench ./bench
ENV PORT=8080
EXPOSE 8080
CMD ["node", "server.mjs"]
