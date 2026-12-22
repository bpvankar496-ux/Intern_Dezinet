import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import path from "path";

const PROTO = process.env.PROTO_PATH ?? path.resolve(__dirname, "../../../../contracts/proto/workflow.proto");
const def = protoLoader.loadSync(PROTO, { keepCase: true, defaults: true });
const pkg: any = grpc.loadPackageDefinition(def).workflow;
const client = new pkg.WorkflowGenerator(
  process.env.AI_SERVICE_URL ?? "localhost:50051",
  grpc.credentials.createInsecure()
);

const call = (method: string, req: object) =>
  new Promise<any>((resolve, reject) =>
    client[method](req, { deadline: Date.now() + 90_000 }, (err: Error | null, res: any) =>
      err ? reject(err) : resolve(res)
    )
  );

export const checkHealth = () => call("CheckHealth", {});
export const generate = (prompt: string) => call("GenerateWorkflow", { prompt });
export const refine = (workflowJson: string, instruction: string) =>
  call("RefineWorkflow", { workflow_json: workflowJson, instruction });
export const review = (workflowJson: string) => call("ReviewWorkflow", { workflow_json: workflowJson });
export const validate = (workflowJson: string) => call("ValidateWorkflow", { workflow_json: workflowJson });
