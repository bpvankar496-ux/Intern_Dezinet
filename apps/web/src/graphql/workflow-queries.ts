const WF = `workflow_id name source nodes { id type label role description sla } edges { source target condition }`;

export const REGISTER = `mutation($u: String!, $p: String!) { register(username: $u, password: $p) { token username } }`;
export const LOGIN = `mutation($u: String!, $p: String!) { login(username: $u, password: $p) { token username } }`;
export const GENERATE = `mutation($prompt: String!) { generateWorkflowFromText(prompt: $prompt) { ${WF} } }`;
export const REFINE = `mutation($workflow: WorkflowInput!, $instruction: String!) { refineWorkflow(workflow: $workflow, instruction: $instruction) { ${WF} } }`;
export const REVIEW = `mutation($workflow: WorkflowInput!) { reviewWorkflow(workflow: $workflow) { severity title detail node_id } }`;
export const VALIDATE = `mutation($workflow: WorkflowInput!) { validateWorkflowGraph(workflow: $workflow) { valid errors } }`;
export const SAVE = `mutation($workflow: WorkflowInput!) { saveWorkflow(workflow: $workflow) { ${WF} } }`;
export const DELETE = `mutation($id: ID!) { deleteWorkflow(id: $id) }`;
export const SHARE = `mutation($id: ID!) { shareWorkflow(id: $id) }`;
export const UNSHARE = `mutation($id: ID!) { unshareWorkflow(id: $id) }`;
export const LIST = `query { listGeneratedWorkflows { ${WF} } }`;
export const GET = `query($id: ID!) { workflow(id: $id) { ${WF} } }`;
export const VERSIONS = `query($id: ID!) { workflowVersions(id: $id) { version created_at } }`;
export const VERSION = `query($id: ID!, $v: Int!) { workflowVersion(id: $id, version: $v) { ${WF} } }`;
export const SHARED = `query($token: String!) { sharedWorkflow(token: $token) { ${WF} } }`;
