FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY server.js ./
RUN apk --no-cache add curl
EXPOSE 4000
CMD ["npm", "start"]
