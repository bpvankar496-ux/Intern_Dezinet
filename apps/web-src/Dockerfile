FROM node:22-slim
WORKDIR /app
COPY apps/web/package*.json ./
RUN npm install
COPY apps/web/ .
# This URL is called from the user's BROWSER, so it must be reachable from the host
ARG NEXT_PUBLIC_GRAPHQL_URL=http://localhost:4000/
ENV NEXT_PUBLIC_GRAPHQL_URL=$NEXT_PUBLIC_GRAPHQL_URL
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
