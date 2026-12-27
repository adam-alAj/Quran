import { Injectable } from "@nestjs/common";
import * as argon2 from "argon2";

@Injectable()
export class PasswordHashService {
  hash(password: string): Promise<string> {
    if (password.length === 0) throw new Error("Password must not be empty.");
    return argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 19_456,
      timeCost: 2,
      parallelism: 1,
    });
  }

  async verify(passwordHash: string, candidate: string): Promise<boolean> {
    try {
      return await argon2.verify(passwordHash, candidate);
    } catch {
      return false;
    }
  }
}
