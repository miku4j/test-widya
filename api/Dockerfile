FROM node:26-bookworm

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm install

COPY . .

EXPOSE 3000

CMD ./node_modules/.bin/drizzle-kit push && npm run dev
