#!/bin/sh
# run from services/ai-generator
python -m grpc_tools.protoc -I../../contracts/proto --python_out=app/generated --grpc_python_out=app/generated ../../contracts/proto/workflow.proto
