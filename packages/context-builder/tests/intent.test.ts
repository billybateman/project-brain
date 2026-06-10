import { detectIntent } from "../src/intent";
import assert from "assert";

function testIntent() {
  console.log("Running Intent Detection Tests...");

  const test1 = detectIntent("Add MFA to registration");
  assert.strictEqual(test1.feature, "Authentication");
  assert.strictEqual(test1.action, "create");
  console.log("✓ Test 1 Passed: MFA -> Authentication");

  const test2 = detectIntent("Fix bug in user profile");
  assert.strictEqual(test2.feature, "User Management");
  assert.strictEqual(test2.action, "fix");
  console.log("✓ Test 2 Passed: profile -> User Management");

  const test3 = detectIntent("List all items in dashboard");
  assert.strictEqual(test3.feature, "Dashboard");
  assert.strictEqual(test3.action, "read");
  console.log("✓ Test 3 Passed: dashboard -> Dashboard");

  console.log("\nAll Intent Tests Passed!\n");
}

try {
  testIntent();
} catch (err) {
  console.error("Test Failed:", err);
  process.exit(1);
}
