
FROM node:22-slim

WORKDIR /app

# Copy root package.json for local file dependency
COPY package.json ./package.json

# Copy web package files
COPY apps/web/package*.json ./apps/web/

# Install dependencies from web directory
WORKDIR /app/apps/web
RUN npm install

# Copy web application source
COPY apps/web/ ./

# GraphQL API URL
ARG NEXT_PUBLIC_GRAPHQL_URL
ENV NEXT_PUBLIC_GRAPHQL_URL=$NEXT_PUBLIC_GRAPHQL_URL

ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID

# Production build
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
