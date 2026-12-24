FROM node:24-bookworm
RUN apt-get update && apt-get install -y python3 python3-venv
WORKDIR /app
COPY . .
RUN npm --prefix apps/web ci && npm --prefix services/api-gateway ci
RUN python3 -m venv /venv && /venv/bin/pip install -r services/ai-generator/requirements.txt
RUN mkdir -p services/ai-generator/app/generated && /venv/bin/python -m grpc_tools.protoc -Icontracts/proto --python_out=services/ai-generator/app/generated --grpc_python_out=services/ai-generator/app/generated contracts/proto/workflow.proto
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV NEXT_PUBLIC_GRAPHQL_URL=/graphql
RUN npm --prefix apps/web run build
CMD ["bash", "-c", "(cd services/ai-generator && PORT=50051 /venv/bin/python -m app.grpc_server) & PORT=4000 npm --prefix services/api-gateway start & npm --prefix apps/web exec -- next start apps/web -p ${PORT:-10000} & wait -n"]
