import {it,expect,vi} from "vitest";
import {encryptToken,decryptToken} from "../src/lib/crypto";
it("encrypts secrets with workspace-bound authentication",()=>{vi.stubEnv("TOKEN_ENCRYPTION_KEY",Buffer.alloc(32,7).toString("base64"));const token="test-token-not-a-real-secret";const encrypted=encryptToken(token,"workspace-a");expect(encrypted).not.toContain(token);expect(decryptToken(encrypted,"workspace-a")).toBe(token);expect(()=>decryptToken(encrypted,"workspace-b")).toThrow();vi.unstubAllEnvs();});
