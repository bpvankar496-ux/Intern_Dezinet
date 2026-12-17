FROM node:22-slim
WORKDIR /app/services/api-gateway
COPY services/api-gateway/package*.json ./
RUN npm install
COPY services/api-gateway/ .
COPY contracts /app/contracts
ENV PROTO_PATH=/app/contracts/proto/workflow.proto DB_FILE=/data/workflows.db
EXPOSE 4000
CMD ["npm", "start"]
