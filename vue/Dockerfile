FROM node:26-bookworm

WORKDIR /app

COPY shared /shared
COPY vue/package.json vue/package-lock.json ./
RUN npm install

COPY vue/ .

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
