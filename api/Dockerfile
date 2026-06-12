FROM node:26-bookworm

WORKDIR /app

COPY shared /shared
COPY api/package.json api/package-lock.json ./
RUN npm install

COPY api/ .

EXPOSE 3000

CMD ./node_modules/.bin/drizzle-kit push --force && npm run dev
