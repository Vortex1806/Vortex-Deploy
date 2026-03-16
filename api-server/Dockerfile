FROM node:20

WORKDIR /app

# install docker CLI
RUN apt-get update && \
    apt-get install -y docker.io

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 9000

CMD ["node","index.js"]