# GraphQL API (http://localhost:4000/)
Send `Authorization: Bearer <token>` (from `login` / `register`) on every call except `sharedWorkflow`.
```graphql
mutation { register(username: "alice", password: "min 8 chars") { token } }
mutation { login(username: "alice", password: "...") { token } }
mutation($w: WorkflowInput!) { reviewWorkflow(workflow: $w) { severity title detail node_id } }
query { workflowVersions(id: "WF-ABC123") { version created_at } }
query { workflowVersion(id: "WF-ABC123", version: 1) { name } }
mutation { shareWorkflow(id: "WF-ABC123") }      # returns a token; link = /share/<token>
query { sharedWorkflow(token: "...") { name } }   # public, read-only
mutation { unshareWorkflow(id: "WF-ABC123") }
```
```graphql
query    { listGeneratedWorkflows { workflow_id name source } }
query    { workflow(id: "WF-ABC123") { name nodes { id type label } edges { source target condition } } }
mutation { generateWorkflowFromText(prompt: "Verify payment. If paid, approve. Otherwise, reject.") { workflow_id name } }
mutation($w: WorkflowInput!) { refineWorkflow(workflow: $w, instruction: "add notify manager after verify payment") { name } }
mutation($w: WorkflowInput!) { validateWorkflowGraph(workflow: $w) { valid errors } }
mutation($w: WorkflowInput!) { saveWorkflow(workflow: $w) { workflow_id } }   # rejects invalid graphs
mutation { deleteWorkflow(id: "WF-ABC123") }
```
Limits: prompt 2000 chars, instruction 500 chars. `generate` saves automatically; `refine` does not (press Save).
