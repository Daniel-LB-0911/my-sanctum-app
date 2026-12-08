FROM mcr.microsoft.com/playwright:v1.65.2-noble

WORKDIR /e2e

COPY package.json package-lock.json* ./
RUN npm install

COPY . .