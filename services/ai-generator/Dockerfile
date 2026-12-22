FROM python:3.12-slim
WORKDIR /srv
COPY services/ai-generator/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY services/ai-generator/ .
COPY contracts/proto /proto
COPY packages/shared/schemas /srv/schemas
RUN mkdir -p app/generated && python -m grpc_tools.protoc -I/proto --python_out=app/generated --grpc_python_out=app/generated /proto/workflow.proto
ENV SCHEMA_PATH=/srv/schemas/workflow.schema.json
EXPOSE 50051
CMD ["python", "-m", "app.grpc_server"]
