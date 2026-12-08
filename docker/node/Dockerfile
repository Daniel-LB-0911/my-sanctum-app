FROM node:22-alpine

WORKDIR /app

# 複製依賴檔並使用 yarn 安裝
COPY package.json yarn.lock* ./
RUN yarn install

COPY . .

EXPOSE 5173

CMD ["yarn", "dev", "--host", "0.0.0.0", "--port", "5173"]