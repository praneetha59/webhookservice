FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
RUN apk --no-cache add curl
EXPOSE 3000
CMD ["npm", "start"]
