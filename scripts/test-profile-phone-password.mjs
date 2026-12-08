import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import ts from "typescript";
import { hash } from "bcryptjs";

// Exercise the actual route with isolated session/database boundaries; no live accounts are modified.
const require = createRequire(import.meta.url);
const user = {
  id: "profile-test",
  email: "profile@example.invalid",
  student_number: "01012345678",
  password_hash: await hash("current-test-password", 4),
};
let writes = [];
let tokens = [];
const mocks = {
  "@/lib/session": { getServerSession: async () => ({ user: { id: user.id, role: "STUDENT" } }) },
  "@/lib/auth": { authOptions: {} },
  "@/lib/request-origin": { isAllowedRequestOrigin: () => true },
  "@/lib/account-tokens": { issueAccountToken: async (...args) => { tokens.push(args); } },
  "@/lib/db": {
    getUserById: async () => user,
    getUserByEmailExcludingId: async () => null,
    updateUser: async (id, data) => { writes.push({ id, data }); },
    clearCurrentSessionId: async () => {},
  },
};
const source = readFileSync(new URL("../app/api/user/profile/route.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const context = vm.createContext({
  exports: {},
  require: (id) => Object.hasOwn(mocks, id) ? mocks[id] : require(id),
});
vm.runInContext(compiled, context);
async function patch(body) {
  writes = [];
  tokens = [];
  return context.exports.PATCH({ json: async () => body });
}

for (const currentPassword of [undefined, "", "wrong-test-password"]) {
  const response = await patch({
    student_number: "01112345678", name: "Changed name", email: "new@example.invalid", currentPassword,
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, "أدخل كلمة المرور الحالية الصحيحة");
  assert.equal(writes.length, 0, "failed verification must not save any profile changes");
  assert.equal(tokens.length, 0, "failed verification must not issue email tokens");
  // Also check phone-only requests so other protected fields cannot mask a regression.
  assert.equal((await patch({ student_number: "01112345678", currentPassword })).status, 400);
  assert.equal(writes.length, 0);
}
assert.equal((await patch({ student_number: "01112345678", currentPassword: "current-test-password" })).status, 200);
assert.equal(writes.length, 1);
assert.equal(writes[0].data.student_number, "01112345678");
assert.equal((await patch({ name: "New name" })).status, 200);
assert.equal((await patch({ student_number: user.student_number, name: "New name" })).status, 200);
for (const body of [{ email: "new@example.invalid" }, { password: "new-test-password" }]) {
  assert.equal((await patch(body)).status, 400);
  assert.equal(writes.length, 0);
}
const previousPhone = user.student_number;
user.student_number = null;
assert.equal((await patch({ student_number: "01112345678" })).status, 400);
assert.equal(writes.length, 0);
assert.equal((await patch({ student_number: "01112345678", currentPassword: "current-test-password" })).status, 200);
user.student_number = previousPhone;
console.log("PASS: phone changes require the current password; failed verification prevents all writes; other profile updates retain their behavior.");
