import { ApolloServer } from "@apollo/server";
import { startStandaloneServer } from "@apollo/server/standalone";
import { readFileSync } from "fs";
import path from "path";
import { Ctx, resolvers } from "./resolvers/workflow.resolver";
import { verifyToken } from "./services/auth";

const typeDefs = readFileSync(path.join(__dirname, "schema/workflow.graphql"), "utf8");

async function main() {
  const server = new ApolloServer<Ctx>({ typeDefs, resolvers });
  const { url } = await startStandaloneServer(server, {
    listen: { port: Number(process.env.PORT ?? 4000) },
    context: async ({ req }) => ({
      user: verifyToken(req.headers.authorization?.replace(/^Bearer /, "")),
      ip: req.socket.remoteAddress ?? "unknown",
    }),
  });
  console.log(`GraphQL gateway ready at ${url}`);
}
main();
