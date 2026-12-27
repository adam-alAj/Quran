import type { UserRoleName } from "../generated/prisma/client.js";

export type AuthenticatedUser = {
  userId: string;
  sessionId: string;
  roles: UserRoleName[];
};

declare global {
  // Express request augmentation uses the upstream ambient namespace contract.
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUser;
    }
  }
}
