FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
COPY apps ./apps
COPY packages ./packages
COPY turbo.json ./
COPY tsconfig.base.json ./
RUN npm install --legacy-peer-deps
CMD ["npm", "run", "dev"]
