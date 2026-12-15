# Vamsha: Node server (site + desk + API), no npm install needed at runtime. Lyzr keys come from the environment, never the image.
FROM node:22-alpine
WORKDIR /app
COPY package.json server.mjs ./
COPY core ./core
COPY web ./web
COPY bench/results.json ./bench/results.json
COPY test/fixtures ./test/fixtures
ENV PORT=8080
EXPOSE 8080
CMD ["node", "server.mjs"]
